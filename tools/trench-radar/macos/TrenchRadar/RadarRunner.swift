import AppKit
import Combine
import Darwin
import Foundation

final class RadarRunner: ObservableObject {
    /// User intent: live alerts (persisted). Toggle always reflects this.
    @Published private(set) var wantsLiveAlerts = false
    @Published private(set) var isCollecting = false
    @Published private(set) var statusLine = "Starting…"

    private var process: Process?
    private let defaultsKey = "trenchRadarHome"
    private let wantsLiveKey = "trenchRadarWantsLive"
    private var healthTimer: Timer?

    var radarHome: URL {
        if let saved = UserDefaults.standard.string(forKey: defaultsKey), !saved.isEmpty {
            return URL(fileURLWithPath: saved, isDirectory: true)
        }
        let dev = URL(fileURLWithPath: NSHomeDirectory())
            .appendingPathComponent("Projects/memecoin-terminal/tools/trench-radar", isDirectory: true)
        return dev
    }

    private var pythonURL: URL { radarHome.appendingPathComponent(".venv/bin/python3") }
    private var scriptURL: URL { radarHome.appendingPathComponent("radar.py") }
    private var logURL: URL { radarHome.appendingPathComponent("radar.log") }
    private var armedFlagURL: URL { radarHome.appendingPathComponent(".radar_armed") }
    private var pidFileURL: URL { radarHome.appendingPathComponent(".radar.pid") }

    init() {
        wantsLiveAlerts = UserDefaults.standard.bool(forKey: wantsLiveKey)
    }

    func startBackendAndWatchdog() {
        startHealthWatchdog()
        applyLivePreference(wantsLiveAlerts, userInitiated: false)
    }

    /// Menu toggle — always updates UI state immediately, then syncs backend.
    func setLiveAlerts(_ live: Bool) {
        wantsLiveAlerts = live
        UserDefaults.standard.set(live, forKey: wantsLiveKey)
        applyLivePreference(live, userInitiated: true)
    }

    private func applyLivePreference(_ live: Bool, userInitiated: Bool) {
        setRadarArmed(live)
        if !live {
            killOverlayChildren()
        }
        spawnProcessIfNeeded()
        wantsLiveAlerts = live
        refreshStatus()
        if userInitiated {
            NSLog("TrenchRadar: live alerts \(live ? "ON" : "OFF (silent logging)")")
        }
    }

    func quitCompletely() {
        healthTimer?.invalidate()
        healthTimer = nil
        setRadarArmed(false)
        killOverlayChildren()
        terminateRadarProcess(force: true)
        killStrayRadarScripts()
        process = nil
        isCollecting = false
        statusLine = "Quit"
    }

    private func startHealthWatchdog() {
        healthTimer?.invalidate()
        healthTimer = Timer.scheduledTimer(withTimeInterval: 8, repeats: true) { [weak self] _ in
            self?.healthCheck()
        }
        if let healthTimer {
            RunLoop.main.add(healthTimer, forMode: .common)
        }
    }

    /// Keep python running; restore armed flag from persisted toggle.
    func healthCheck() {
        if let proc = process, proc.isRunning {
            isCollecting = true
            setRadarArmed(wantsLiveAlerts)
            refreshStatus()
            return
        }
        if process != nil {
            process = nil
            isCollecting = false
            statusLine = "Reconnecting backend…"
        }
        spawnProcessIfNeeded()
        setRadarArmed(wantsLiveAlerts)
    }

    private func refreshStatus() {
        if !isCollecting {
            statusLine = "Backend starting… (toggle still works)"
            return
        }
        statusLine = wantsLiveAlerts
            ? "Live — sound + Chrome on alerts"
            : "Silent — logging alerts & signals (no sound/tabs)"
    }

    private func setRadarArmed(_ on: Bool) {
        try? (on ? "1" : "0").write(to: armedFlagURL, atomically: true, encoding: .utf8)
    }

    private func killOverlayChildren() {
        let pkill = Process()
        pkill.executableURL = URL(fileURLWithPath: "/usr/bin/pkill")
        pkill.arguments = ["-f", "overlay.py --show"]
        try? pkill.run()
        pkill.waitUntilExit()
    }

    private func terminateRadarProcess(force: Bool) {
        if let proc = process, proc.isRunning {
            let pid = proc.processIdentifier
            kill(pid, SIGTERM)
            if force {
                usleep(400_000)
                if proc.isRunning { kill(pid, SIGKILL) }
            }
        }
        if let pidText = try? String(contentsOf: pidFileURL, encoding: .utf8),
           let pid = Int32(pidText.trimmingCharacters(in: .whitespacesAndNewlines)), pid > 0 {
            kill(-pid, SIGTERM)
            if force {
                usleep(400_000)
                kill(-pid, SIGKILL)
            }
        }
        try? FileManager.default.removeItem(at: pidFileURL)
    }

    private func killStrayRadarScripts() {
        let needle = radarHome.path + "/radar.py"
        let pkill = Process()
        pkill.executableURL = URL(fileURLWithPath: "/usr/bin/pkill")
        pkill.arguments = ["-f", needle]
        try? pkill.run()
        pkill.waitUntilExit()
    }

    private func spawnProcessIfNeeded() {
        if let proc = process, proc.isRunning {
            isCollecting = true
            refreshStatus()
            return
        }

        guard FileManager.default.fileExists(atPath: scriptURL.path) else {
            isCollecting = false
            statusLine = "Missing radar.py — open trench-radar folder"
            return
        }
        guard FileManager.default.fileExists(atPath: pythonURL.path) else {
            isCollecting = false
            statusLine = "Run: python3 -m venv .venv && pip install -r requirements.txt"
            return
        }

        let proc = Process()
        proc.executableURL = pythonURL
        proc.arguments = [scriptURL.path]
        proc.currentDirectoryURL = radarHome
        var env = ProcessInfo.processInfo.environment
        env["PATH"] = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:" + (env["PATH"] ?? "")
        proc.environment = env

        if !FileManager.default.fileExists(atPath: logURL.path) {
            FileManager.default.createFile(atPath: logURL.path, contents: Data())
        }
        if let handle = try? FileHandle(forWritingTo: logURL) {
            handle.seekToEndOfFile()
            proc.standardOutput = handle
            proc.standardError = handle
        }

        proc.terminationHandler = { [weak self] _ in
            DispatchQueue.main.async {
                guard let self else { return }
                self.process = nil
                self.isCollecting = false
                if let tail = try? String(contentsOf: self.logURL, encoding: .utf8) {
                    if tail.contains("Address already in use") {
                        self.statusLine = "Backend crashed (port busy) — retrying…"
                    } else if tail.contains("Traceback") {
                        self.statusLine = "Backend crashed — retrying… (see logs)"
                    } else {
                        self.statusLine = "Backend stopped — retrying…"
                    }
                } else {
                    self.statusLine = "Backend stopped — retrying…"
                }
                DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                    self.healthCheck()
                }
            }
        }

        do {
            try proc.run()
            process = proc
            isCollecting = true
            refreshStatus()
        } catch {
            isCollecting = false
            statusLine = "Start failed: \(error.localizedDescription)"
        }
    }

    func openConfigFolder() { NSWorkspace.shared.open(radarHome) }

    func openLogs() {
        if !FileManager.default.fileExists(atPath: logURL.path) {
            FileManager.default.createFile(atPath: logURL.path, contents: Data())
        }
        runOpen(arguments: ["-e", logURL.path])
    }

    func openDashboard() {
        openUrlInChrome("http://127.0.0.1:8765")
    }

    func openLastCoinInChrome() {
        let alertsURL = radarHome.appendingPathComponent("alerts.jsonl")
        guard let text = try? String(contentsOf: alertsURL, encoding: .utf8) else {
            statusLine = "No alerts yet"
            return
        }
        for line in text.split(separator: "\n").reversed() {
            guard let data = line.data(using: .utf8),
                  let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                  let mint = obj["mint"] as? String, !mint.isEmpty
            else { continue }
            openAxiomThenDexInChrome(
                axiom: "https://axiom.trade/t/\(mint)?chain=sol",
                dex: "https://dexscreener.com/solana/\(mint)"
            )
            let sym = obj["symbol"] as? String ?? String(mint.prefix(8))
            statusLine = "Opened Axiom + Dex · \(sym)"
            return
        }
        statusLine = "No mint in recent alerts"
    }

    private func runOpen(arguments: [String]) {
        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: "/usr/bin/open")
        proc.arguments = arguments
        try? proc.run()
    }

    private func openAxiomThenDexInChrome(axiom: String, dex: String) {
        let ax = axiom.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "\"", with: "\\\"")
        let dx = dex.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "\"", with: "\\\"")
        let script = """
        tell application "Google Chrome"
            activate
            if (count of windows) = 0 then make new window
            tell front window
                set URL of active tab to "\(ax)"
                make new tab at end of tabs with properties {URL:"\(dx)"}
                set active tab index to ((count of tabs) - 1)
            end tell
        end tell
        """
        runAppleScript(script)
    }

    /// Same Chrome path as alerts — avoids macOS default browser (Brave).
    private func openUrlInChrome(_ url: String) {
        let u = url.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "\"", with: "\\\"")
        let script = """
        tell application "Google Chrome"
            activate
            if (count of windows) = 0 then make new window
            tell front window
                set URL of active tab to "\(u)"
            end tell
        end tell
        """
        if runAppleScript(script) { return }
        runOpen(arguments: ["-a", "Google Chrome", url])
    }

    @discardableResult
    private func runAppleScript(_ script: String) -> Bool {
        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: "/usr/bin/osascript")
        proc.arguments = ["-e", script]
        do {
            try proc.run()
            proc.waitUntilExit()
            return proc.terminationStatus == 0
        } catch {
            return false
        }
    }
}

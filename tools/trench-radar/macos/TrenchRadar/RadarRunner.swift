import AppKit
import Combine
import Foundation

final class RadarRunner: ObservableObject {
    @Published private(set) var isRunning = false
    @Published private(set) var statusLine = "Off"

    private var process: Process?
    private let defaultsKey = "trenchRadarHome"

    /// Folder containing radar.py, config.yaml, .venv
    var radarHome: URL {
        if let saved = UserDefaults.standard.string(forKey: defaultsKey), !saved.isEmpty {
            return URL(fileURLWithPath: saved, isDirectory: true)
        }
        let dev = URL(fileURLWithPath: NSHomeDirectory())
            .appendingPathComponent("Projects/memecoin-terminal/tools/trench-radar", isDirectory: true)
        return dev
    }

    private var pythonURL: URL {
        radarHome.appendingPathComponent(".venv/bin/python3")
    }

    private var scriptURL: URL {
        radarHome.appendingPathComponent("radar.py")
    }

    private var logURL: URL {
        radarHome.appendingPathComponent("radar.log")
    }

    func start() {
        stop()
        guard FileManager.default.fileExists(atPath: scriptURL.path) else {
            statusLine = "Missing radar.py — set folder in README"
            isRunning = false
            return
        }
        let py = pythonURL
        if !FileManager.default.fileExists(atPath: py.path) {
            statusLine = "Run: python3 -m venv .venv && pip install -r requirements.txt"
            isRunning = false
            return
        }

        let proc = Process()
        proc.executableURL = py
        proc.arguments = [scriptURL.path]
        proc.currentDirectoryURL = radarHome
        var env = ProcessInfo.processInfo.environment
        env["PATH"] = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:" + (env["PATH"] ?? "")
        proc.environment = env

        let log = logURL
        if !FileManager.default.fileExists(atPath: log.path) {
            FileManager.default.createFile(atPath: log.path, contents: Data())
        }
        if let handle = try? FileHandle(forWritingTo: log) {
            handle.seekToEndOfFile()
            proc.standardOutput = handle
            proc.standardError = handle
        }

        proc.terminationHandler = { [weak self] _ in
            DispatchQueue.main.async {
                guard let self else { return }
                self.isRunning = false
                if let tail = try? String(contentsOf: self.logURL, encoding: .utf8) {
                    if tail.contains("Address already in use") {
                        self.statusLine = "Crashed: port 8765 busy — pull latest radar.py"
                    } else if tail.contains("Traceback") {
                        self.statusLine = "Crashed — Open logs"
                    } else {
                        self.statusLine = "Stopped"
                    }
                } else {
                    self.statusLine = "Stopped"
                }
            }
        }

        do {
            try proc.run()
            process = proc
            isRunning = true
            statusLine = "Listening (pulse + J7 if configured)"
        } catch {
            statusLine = "Start failed: \(error.localizedDescription)"
            isRunning = false
        }
    }

    func stop() {
        process?.terminate()
        process = nil
        isRunning = false
        statusLine = "Off"
    }

    func openConfigFolder() {
        NSWorkspace.shared.open(radarHome)
    }

    func openLogs() {
        if !FileManager.default.fileExists(atPath: logURL.path) {
            FileManager.default.createFile(atPath: logURL.path, contents: Data())
        }
        runOpen(arguments: ["-e", logURL.path])
    }

    func openDashboard() {
        runOpen(arguments: ["http://127.0.0.1:8765"])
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
            let axiom = "https://axiom.trade/t/\(mint)?chain=sol"
            let dex = "https://dexscreener.com/solana/\(mint)"
            runOpen(arguments: ["-a", "Google Chrome", axiom])
            runOpen(arguments: ["-a", "Google Chrome", dex])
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
}

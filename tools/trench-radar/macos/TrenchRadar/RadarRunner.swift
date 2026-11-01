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
        FileManager.default.createFile(atPath: log.path, contents: nil)
        if let handle = try? FileHandle(forWritingTo: log) {
            handle.seekToEndOfFile()
            proc.standardOutput = handle
            proc.standardError = handle
        }

        proc.terminationHandler = { [weak self] _ in
            DispatchQueue.main.async {
                self?.isRunning = false
                self?.statusLine = "Stopped"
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
        NSWorkspace.shared.open(logURL)
    }
}

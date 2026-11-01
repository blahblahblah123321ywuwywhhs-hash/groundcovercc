import AppKit
import SwiftUI

/// Dock icon click: menu bar apps have no main window — bring app forward so the menu bar extra can receive clicks.
final class TrenchRadarAppDelegate: NSObject, NSApplicationDelegate {
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        NSApp.activate(ignoringOtherApps: true)
        return true
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.activate(ignoringOtherApps: true)
    }
}

@main
struct TrenchRadarApp: App {
    @NSApplicationDelegateAdaptor(TrenchRadarAppDelegate.self) private var appDelegate
    @StateObject private var runner = RadarRunner()

    var body: some Scene {
        MenuBarExtra("Trench Radar", systemImage: runner.isRunning ? "dot.radiowaves.left.and.right" : "power") {
            VStack(alignment: .leading, spacing: 10) {
                Toggle(
                    "Radar ON",
                    isOn: Binding(
                        get: { runner.isRunning },
                        set: { on in
                            if on { runner.start() } else { runner.stop() }
                        }
                    )
                )
                .toggleStyle(.switch)

                Text(runner.statusLine)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: 260, alignment: .leading)

                Divider()

                Button("Open config folder") { runner.openConfigFolder() }
                Button("Open logs") { runner.openLogs() }
                Button("Quit") { NSApplication.shared.terminate(nil) }
            }
            .padding(12)
            .onAppear { NSApp.activate(ignoringOtherApps: true) }
        }
        .menuBarExtraStyle(.window)
    }
}

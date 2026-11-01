import AppKit
import Combine
import SwiftUI

struct MenuBarRootView: View {
    @ObservedObject var runner: RadarRunner

    var body: some View {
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
        .frame(width: 280)
    }
}

/// AppKit status item — shows reliably; SwiftUI `MenuBarExtra` often missing in ad‑hoc Xcode projects.
final class TrenchRadarAppDelegate: NSObject, NSApplicationDelegate {
    let runner = RadarRunner()

    private var statusItem: NSStatusItem?
    private var popover: NSPopover?
    private var cancellables = Set<AnyCancellable>()

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)

        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        statusItem = item

        if let button = item.button {
            button.target = self
            button.action = #selector(statusItemClicked(_:))
            button.sendAction(on: [.leftMouseUp, .rightMouseUp])
        }

        let pop = NSPopover()
        pop.behavior = .transient
        pop.contentViewController = NSHostingController(rootView: MenuBarRootView(runner: runner))
        popover = pop

        updateStatusIcon(running: runner.isRunning)

        runner.$isRunning
            .receive(on: RunLoop.main)
            .sink { [weak self] running in
                self?.updateStatusIcon(running: running)
            }
            .store(in: &cancellables)
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        showPopover()
        return true
    }

    @objc private func statusItemClicked(_ sender: NSStatusBarButton) {
        let event = NSApp.currentEvent
        if event?.type == .rightMouseUp {
            runner.openLogs()
            return
        }
        togglePopover()
    }

    private func togglePopover() {
        guard let popover, let button = statusItem?.button else { return }
        if popover.isShown {
            popover.performClose(nil)
        } else {
            popover.show(relativeTo: button.bounds, of: button, preferredEdge: .minY)
            NSApp.activate(ignoringOtherApps: true)
        }
    }

    private func showPopover() {
        guard let popover, !popover.isShown, let button = statusItem?.button else { return }
        popover.show(relativeTo: button.bounds, of: button, preferredEdge: .minY)
        NSApp.activate(ignoringOtherApps: true)
    }

    private func updateStatusIcon(running: Bool) {
        let name = running ? "dot.radiowaves.left.and.right" : "power"
        let image = NSImage(systemSymbolName: name, accessibilityDescription: "Trench Radar")
        image?.isTemplate = true
        statusItem?.button?.image = image
        statusItem?.button?.toolTip = running ? "Trench Radar — ON" : "Trench Radar — OFF"
    }
}

@main
struct TrenchRadarApp: App {
    @NSApplicationDelegateAdaptor(TrenchRadarAppDelegate.self) private var appDelegate

    var body: some Scene {
        Settings {
            VStack(alignment: .leading, spacing: 8) {
                Text("Trench Radar")
                    .font(.headline)
                Text("Click the power icon in the menu bar (top-right). Right‑click the icon to open logs.")
                    .foregroundStyle(.secondary)
            }
            .padding(20)
            .frame(width: 360)
        }
    }
}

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

            Button("Show last coin (Chrome)") { runner.openLastCoinInChrome() }
            Button("Open dashboard") { runner.openDashboard() }
            Button("Open trench-radar folder") { runner.openConfigFolder() }
            Button("Open logs") { runner.openLogs() }
            Button("Quit") { NSApplication.shared.terminate(nil) }
        }
        .padding(12)
        .frame(width: 280)
    }
}

final class TrenchRadarApplication: NSObject, NSApplicationDelegate {
    let runner = RadarRunner()

    private var statusItem: NSStatusItem?
    private var popover: NSPopover?
    private var cancellables = Set<AnyCancellable>()

    func applicationDidFinishLaunching(_ notification: Notification) {
        // .regular = Dock icon + menu bar item (.accessory can hide Dock but icon should still show)
        NSApp.setActivationPolicy(.regular)

        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        statusItem = item

        if let button = item.button {
            button.target = self
            button.action = #selector(statusItemClicked(_:))
            button.sendAction(on: [.leftMouseUp, .rightMouseUp])
        } else {
            NSLog("TrenchRadar: status item has no button — menu bar may be full")
        }

        if #available(macOS 13.0, *) {
            statusItem?.isVisible = true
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

        NSApp.activate(ignoringOtherApps: true)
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
        guard let popover, let button = statusItem?.button else { return }
        if !popover.isShown {
            popover.show(relativeTo: button.bounds, of: button, preferredEdge: .minY)
        }
        NSApp.activate(ignoringOtherApps: true)
    }

    private func updateStatusIcon(running: Bool) {
        guard let button = statusItem?.button else { return }
        let name = running ? "dot.radiowaves.left.and.right" : "power"
        let config = NSImage.SymbolConfiguration(pointSize: 13, weight: .semibold)
        let image = NSImage(systemSymbolName: name, accessibilityDescription: "Trench Radar")?
            .withSymbolConfiguration(config)
        image?.isTemplate = true
        button.image = image
        // Text label stays visible when the bar is crowded or SF Symbols fail to render.
        button.title = running ? " TR●" : " TR"
        button.font = NSFont.monospacedSystemFont(ofSize: 12, weight: .bold)
        button.toolTip = running ? "Trench Radar — ON" : "Trench Radar — OFF"
    }
}

@main
enum TrenchRadarMain {
    static func main() {
        let app = NSApplication.shared
        app.delegate = TrenchRadarApplication()
        app.run()
    }
}

import AppKit
import Combine
import SwiftUI

struct MenuBarRootView: View {
    @ObservedObject var runner: RadarRunner

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Toggle(
                "Live alerts (sound + Chrome)",
                isOn: Binding(
                    get: { runner.isLive },
                    set: { on in runner.setLiveAlerts(on) }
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
            Button("Quit") {
                runner.quitCompletely()
                NSApplication.shared.terminate(nil)
            }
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

        runner.startSilentCollection()
        updateStatusIcon(live: runner.isLive, collecting: runner.isCollecting)

        runner.$isLive
            .combineLatest(runner.$isCollecting)
            .receive(on: RunLoop.main)
            .sink { [weak self] live, collecting in
                self?.updateStatusIcon(live: live, collecting: collecting)
            }
            .store(in: &cancellables)

        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationWillTerminate(_ notification: Notification) {
        runner.quitCompletely()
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

    private func updateStatusIcon(live: Bool, collecting: Bool) {
        guard let button = statusItem?.button else { return }
        let name: String
        if live {
            name = "dot.radiowaves.left.and.right"
        } else if collecting {
            name = "waveform.path"
        } else {
            name = "power"
        }
        let config = NSImage.SymbolConfiguration(pointSize: 13, weight: .semibold)
        let image = NSImage(systemSymbolName: name, accessibilityDescription: "Trench Radar")?
            .withSymbolConfiguration(config)
        image?.isTemplate = true
        button.image = image
        button.title = live ? " TR●" : (collecting ? " TR~" : " TR")
        button.font = NSFont.monospacedSystemFont(ofSize: 12, weight: .bold)
        let tip: String
        if live {
            tip = "Trench Radar — live alerts"
        } else if collecting {
            tip = "Trench Radar — silent logging"
        } else {
            tip = "Trench Radar — not running"
        }
        button.toolTip = tip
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

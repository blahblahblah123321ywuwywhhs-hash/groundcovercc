import AppKit
import Combine

/// Native NSMenu on the status item — stable vs SwiftUI popovers (toggle won't vanish).
final class TrenchRadarApplication: NSObject, NSApplicationDelegate {
    let runner = RadarRunner()

    private var statusItem: NSStatusItem?
    private var menu: NSMenu?
    private var liveMenuItem: NSMenuItem?
    private var statusMenuItem: NSMenuItem?
    private var cancellables = Set<AnyCancellable>()

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)

        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        statusItem = item

        guard let button = item.button else {
            NSLog("TrenchRadar: no status bar button — menu bar may be full")
            return
        }

        button.image = statusImage(live: runner.wantsLiveAlerts, collecting: false)
        button.image?.isTemplate = true
        button.title = ""
        button.toolTip = "Trench Radar — click for menu"
        if #available(macOS 13.0, *) {
            item.isVisible = true
        }

        rebuildMenu()
        menu?.delegate = self
        statusItem?.menu = menu
        runner.startBackendAndWatchdog()
        updateStatusIcon(collecting: runner.isCollecting)

        runner.$wantsLiveAlerts
            .combineLatest(runner.$isCollecting, runner.$statusLine)
            .receive(on: RunLoop.main)
            .sink { [weak self] live, collecting, line in
                self?.updateStatusIcon(collecting: collecting)
                self?.liveMenuItem?.state = live ? .on : .off
                self?.statusMenuItem?.title = line
            }
            .store(in: &cancellables)

        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationWillTerminate(_ notification: Notification) {
        runner.quitCompletely()
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        NSApp.activate(ignoringOtherApps: true)
        return true
    }

    @objc private func toggleLiveAlerts() {
        runner.setLiveAlerts(!runner.wantsLiveAlerts)
        liveMenuItem?.state = runner.wantsLiveAlerts ? .on : .off
    }

    @objc private func openDashboard() { runner.openDashboard() }
    @objc private func openLastCoin() { runner.openLastCoinInChrome() }
    @objc private func openFolder() { runner.openConfigFolder() }
    @objc private func openLogs() { runner.openLogs() }
    @objc private func quitApp() {
        runner.quitCompletely()
        NSApplication.shared.terminate(nil)
    }

    private func rebuildMenu() {
        let menu = NSMenu()

        let live = NSMenuItem(
            title: "Live alerts (sound + Chrome)",
            action: #selector(toggleLiveAlerts),
            keyEquivalent: "l"
        )
        live.target = self
        live.state = runner.wantsLiveAlerts ? .on : .off
        liveMenuItem = live
        menu.addItem(live)

        let status = NSMenuItem(title: runner.statusLine, action: nil, keyEquivalent: "")
        status.isEnabled = false
        statusMenuItem = status
        menu.addItem(status)

        menu.addItem(.separator())

        menu.addItem(makeItem("Show last coin (Chrome)", #selector(openLastCoin), ""))
        menu.addItem(makeItem("Open dashboard", #selector(openDashboard), "d"))
        menu.addItem(makeItem("Open trench-radar folder", #selector(openFolder), ""))
        menu.addItem(makeItem("Open logs", #selector(openLogs), ""))

        menu.addItem(.separator())
        menu.addItem(makeItem("Quit Trench Radar", #selector(quitApp), "q"))

        self.menu = menu
    }

    private func makeItem(_ title: String, _ action: Selector, _ key: String) -> NSMenuItem {
        let item = NSMenuItem(title: title, action: action, keyEquivalent: key)
        item.target = self
        return item
    }

    private func updateStatusIcon(collecting: Bool) {
        guard let button = statusItem?.button else { return }
        let live = runner.wantsLiveAlerts
        button.image = statusImage(live: live, collecting: collecting)
        button.image?.isTemplate = true
        if live {
            button.toolTip = "Trench Radar — LIVE alerts"
        } else if collecting {
            button.toolTip = "Trench Radar — silent logging (click menu → Live alerts)"
        } else {
            button.toolTip = "Trench Radar — starting…"
        }
        if #available(macOS 13.0, *) {
            statusItem?.isVisible = true
        }
    }

    private func statusImage(live: Bool, collecting: Bool) -> NSImage? {
        let name: String
        if live {
            name = "dot.radiowaves.left.and.right"
        } else if collecting {
            name = "waveform.path"
        } else {
            name = "antenna.radiowaves.left.and.right"
        }
        let config = NSImage.SymbolConfiguration(pointSize: 14, weight: .semibold)
        return NSImage(systemSymbolName: name, accessibilityDescription: "Trench Radar")?
            .withSymbolConfiguration(config)
    }
}

extension TrenchRadarApplication: NSMenuDelegate {
    func menuWillOpen(_ menu: NSMenu) {
        liveMenuItem?.state = runner.wantsLiveAlerts ? .on : .off
        statusMenuItem?.title = runner.statusLine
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

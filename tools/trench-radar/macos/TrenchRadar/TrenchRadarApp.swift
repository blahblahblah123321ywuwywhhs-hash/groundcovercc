import SwiftUI

@main
struct TrenchRadarApp: App {
    @StateObject private var runner = RadarRunner()

    var body: some Scene {
        MenuBarExtra {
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
        } label: {
            Image(systemName: runner.isRunning ? "dot.radiowaves.left.and.right" : "power")
        }
        .menuBarExtraStyle(.window)
    }
}

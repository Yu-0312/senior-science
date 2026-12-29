import SwiftUI

/// Keep the active experiment distinct even when color differentiation is off.
struct LabModes: View {
    @Binding var mode: LabView.Mode
    @State private var hover: LabView.Mode?

    var body: some View {
        HStack(spacing: 2) {
            ForEach(Array(LabView.Mode.allCases.enumerated()), id: \.offset) { i, item in
                let selected = item == mode
                Button { mode = item } label: {
                    Text(item.rawValue)
                        .lineLimit(1)
                        .font(.system(size: 13.5, weight: .semibold))
                        .foregroundStyle(selected ? Color.ink : hover == item ? .white : .secondaryInk)
                        .padding(.horizontal, 12)
                        .frame(height: 32)
                        .background(selected ? Color.sea : hover == item ? .white.opacity(0.09) : .clear,
                                    in: RoundedRectangle(cornerRadius: 9))
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .onHover { inside in hover = inside ? item : nil }
                .keyboardShortcut(KeyEquivalent(Character(String(i+1))),modifiers:.command)
                .accessibilityAddTraits(selected ? .isSelected : [])
                .accessibilityHint(item.hint)
                .help(item.hint + " (⌘\(i+1))")
            }
        }
        .fixedSize()
        .padding(4)
        .panel(13)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Lab mode")
    }
}

extension View {
    func panel(_ radius: CGFloat) -> some View {
        let shape = RoundedRectangle(cornerRadius: radius,style:.continuous)
        return background(
            LinearGradient(colors: [Color(rgb:0x1c2d40), .surface, Color(rgb:0x141e30)],
                           startPoint: .topLeading, endPoint: .bottomTrailing),in:shape)
            .overlay {
                shape.strokeBorder(LinearGradient(colors: [.white.opacity(0.13), .white.opacity(0.045)],
                            startPoint: .topLeading, endPoint: .bottomTrailing)).allowsHitTesting(false)
            }
    }

    func deskBackdrop() -> some View {
        background {
            ZStack {
                Color.ink
                RadialGradient(colors:[Color(rgb:0x173b4c).opacity(0.48), .clear],
                               center:.topLeading,startRadius:0,endRadius:850)
            }.ignoresSafeArea()
        }
    }
}

/// A labelled control can become a compact glyph in the minimum-size window.
/// The title is always available to keyboard and VoiceOver users.
struct DeskActions: View {
    let pauseVisible: Bool
    let pauseEnabled: Bool
    let still: Bool
    let paused: Bool
    let guided: Bool
    let pause: () -> Void
    let model: () -> Void
    let restart: () -> Void
    var body: some View {
        ViewThatFits(in:.horizontal) {
            buttons.fixedSize()
            buttons.labelStyle(.iconOnly).fixedSize()
        }
    }

    private var buttons: some View {
        HStack(spacing: 13) {
            if pauseVisible {
                Button(action:pause) {
                    Label(still ? "Still" : paused ? "Play" : "Pause",
                          systemImage:still || paused ? "play.fill" : "pause.fill")
                        .frame(minWidth:26,minHeight:32)
                }
                .keyboardShortcut("p",modifiers:[])
                .disabled(still || !pauseEnabled)
                .help(still ? "System Reduce Motion is on" : "Pause or resume particle motion (P)")
            }
            Button(action:model) {
                Label("Model",systemImage:"info.circle").frame(minWidth:26,minHeight:32)
            }.help("View the physics, controls and model assumptions")
            if guided {
                Button(action:restart) {
                    Label("Restart",systemImage:"arrow.counterclockwise").frame(minWidth:26,minHeight:32)
                }.help("Restart the guided lab")
            }
        }.buttonStyle(.borderless).controlSize(.large)
    }
}

struct ChoiceStyle: ButtonStyle {
    var primary = false
    @Environment(\.isEnabled) private var enabled
    @Environment(\.colorSchemeContrast) private var contrast
    func makeBody(configuration: Configuration) -> some View {
        let shape = RoundedRectangle(cornerRadius: 12,style:.continuous)
        let highlighted = primary && enabled
        let colors: [Color] = highlighted
            ? [Color(rgb:0x88f6dc),Color(rgb:0x50dbcb)]
            : [.white.opacity(enabled ? 0.108 : 0.045), .white.opacity(enabled ? 0.07 : 0.025)]
        configuration.label.fontWeight(.semibold)
            .frame(maxWidth:.infinity,minHeight:44)
            .foregroundStyle(!enabled ? Color.secondaryInk : highlighted ? .ink : .white)
            .background(LinearGradient(colors:colors,startPoint:.top,endPoint:.bottom),in:shape)
            .overlay(shape.strokeBorder(.white.opacity(contrast == .increased ? 0.72 : highlighted ? 0.32 : 0.16)))
            .opacity(configuration.isPressed ? 0.77 : 1)
            .contentShape(shape)
    }
}

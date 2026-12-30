import SwiftUI

/// Pasting is always explicit. No inspection of the clipboard on launch.
struct LessonLink: View {
    let site: LabSite
    let japanese: Bool
    let open: (URL) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var address = ""
    @FocusState private var editing: Bool

    private var destination: URL? { site.lessonLink(address) }

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            Label(japanese ? "授業リンクを開く" : "開啟課堂連結", systemImage: "link")
                .font(.title2.weight(.semibold))
            Text(japanese ? "この実験室のリンクを貼り付けると、オフラインで教材を開けます。" :
                 "貼上物理實驗室的實驗、作業或教師節點連結，離線也能開啟。")
                .font(.callout)
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
            TextField("https://\(LabSite.publicHost)/", text: $address)
                .accessibilityLabel(japanese ? "授業リンク" : "課堂連結")
                .textFieldStyle(.roundedBorder)
                .autocorrectionDisabled()
                .focused($editing)
                #if os(iOS)
                .keyboardType(.URL)
                .textInputAutocapitalization(.never)
                .submitLabel(.go)
                #endif
                .onSubmit(enter)
            if destination == nil && !address.isEmpty {
                Text(japanese ? "このアプリにある教材のリンクを入力してください。" :
                     "請確認連結來自 senior-science.vercel.app，且這個版本已收錄該頁。")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
            HStack {
                Spacer()
                Button(japanese ? "キャンセル" : "取消", role: .cancel) { dismiss() }
                    .keyboardShortcut(.cancelAction)
                Button(japanese ? "開く" : "開啟", action: enter)
                    .buttonStyle(.borderedProminent)
                    .keyboardShortcut(.defaultAction)
                    .disabled(destination == nil)
            }
        }
        .padding(24)
        #if os(macOS)
        .frame(width: 480)
        #else
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        #endif
        .onAppear { editing = true }
    }

    private func enter() {
        guard let destination else { return }
        dismiss()
        open(destination)
    }
}

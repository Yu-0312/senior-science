import SwiftUI
import WebKit
import UniformTypeIdentifiers

@main struct PhysicsLabApp: App {
    var body: some Scene {
        WindowGroup {
            #if DEBUG
            if ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil {
                Color.clear
            } else { Classroom() }
            #else
            Classroom()
            #endif
        }
        #if os(macOS)
        .defaultSize(width: 1310, height: 880)
        .commands { ToolbarCommands() }
        #endif
    }
}

private struct ExportDocument: FileDocument {
    static var readableContentTypes: [UTType] { [.data] }
    let data: Data

    init(_ file: LabExport) { data = file.data }
    init(configuration: ReadConfiguration) throws { data = configuration.file.regularFileContents ?? Data() }
    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        FileWrapper(regularFileWithContents: data)
    }
}

#if os(macOS)
private struct Page: NSViewRepresentable {
    let browser: LabBrowser
    func makeNSView(context: Context) -> WKWebView { browser.view }
    func updateNSView(_ nsView: WKWebView, context: Context) {}
}
#else
private struct Page: UIViewRepresentable {
    let browser: LabBrowser
    func makeUIView(context: Context) -> WKWebView { browser.view }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
#endif

private struct Classroom: View {
    @StateObject private var browser = LabBrowser()
    @State private var exporting = false
    @State private var openingLesson = false

    private var ja: Bool { browser.japanese }
    private var exportType: UTType {
        guard let file = browser.download else { return .data }
        return UTType(filenameExtension: (file.name as NSString).pathExtension) ?? .data
    }

    var body: some View {
        NavigationStack {
            ZStack {
                Page(browser: browser)
                if browser.missing {
                    ContentUnavailableView {
                        Label(ja ? "教材を開けません" : "無法開啟實驗", systemImage: "book.closed")
                    } actions: {
                        Button(ja ? "再試行" : "重新載入") { browser.retry() }
                        Button(ja ? "ホーム" : "回首頁") { browser.go("index.html") }
                    }
                    .background(.background)
                } else if !browser.finished && browser.publicURL == nil {
                    ProgressView(ja ? "読み込み中" : "開啟實驗室")
                }
            }
            #if os(macOS)
            .frame(minWidth: 620, minHeight: 440)
            .navigationTitle(browser.title)
            #else
            .navigationBarTitleDisplayMode(.inline)
            #endif
            .toolbar {
                ToolbarItemGroup(placement: .navigation) {
                    Button { browser.view.goBack() } label: {
                        Label(ja ? "戻る" : "上一頁", systemImage: "chevron.left")
                    }
                    .keyboardShortcut("[", modifiers: .command)
                    .disabled(!browser.back)
                    Button { browser.view.goForward() } label: {
                        Label(ja ? "進む" : "下一頁", systemImage: "chevron.right")
                    }
                    .keyboardShortcut("]", modifiers: .command)
                    .disabled(!browser.forward)
                }
                ToolbarItemGroup(placement: .primaryAction) {
                    Button { browser.go("index.html") } label: {
                        Label(ja ? "ホーム" : "回首頁", systemImage: "house")
                    }
                    .keyboardShortcut("0", modifiers: [.command, .shift])
                    if let share = browser.publicURL {
                        ShareLink(item: share) {
                            Label(ja ? "ウェブリンクを共有" : "分享網頁連結", systemImage: "square.and.arrow.up")
                        }
                    }
                    Menu {
                        Button { openingLesson = true } label: {
                            Label(ja ? "授業リンクを開く" : "開啟課堂連結", systemImage: "link")
                        }
                        .keyboardShortcut("l", modifiers: .command)
                        Divider()
                        destination("全部實驗", "実験一覧", "square.grid.2x2", "experiments.html")
                        destination("動手挑戰", "実践問題", "hand.draw", "experiments.html", "challenge")
                        destination("立體專題", "立体プロジェクト", "cube", "missions.html")
                        destination("讀數應用", "測定結果を使う", "ruler", "missions.html", "measurements/apply")
                        Menu {
                            destination("依實驗選節點", "実験から場面を選ぶ", "list.bullet.rectangle", "experiments.html", "teach")
                            destination("圖解挑戰", "作図に挑戦", "pencil.and.ruler", "missions.html", "measurements/teach")
                            destination("讀數應用", "測定結果を使う", "ruler", "missions.html", "measurements/teach/apply")
                            destination("光電效應 · Threshold", "光電効果 · Threshold", "sun.max",
                                        "index.html", "photoelectric?threshold=dark&teach=1")
                            Menu {
                                destination("01 · 兩個零", "01 · 二つのゼロ", "circle.dotted",
                                            "index.html", "photoelectric?threshold=dark&teach=1&ask=meters")
                                destination("02 · 畫出位置", "02 · 位置を描く", "pencil.and.outline",
                                            "index.html", "photoelectric?threshold=dark&teach=1&ask=draw")
                                destination("03 · 關掉反向電壓", "03 · 逆電圧をゼロにする", "bolt.slash",
                                            "index.html", "photoelectric?threshold=dark&teach=1&ask=zero")
                                destination("04 · 找出回程", "04 · 折り返しを追う", "arrow.uturn.left",
                                            "index.html", "photoelectric?threshold=trace&teach=1&ask=passes")
                                destination("05 · 五倍光子率", "05 · 毎秒の光子数を5倍に", "sun.max",
                                            "index.html", "photoelectric?threshold=arrival&teach=1&ask=rate")
                                destination("06 · 改變波長", "06 · 波長を変える", "waveform",
                                            "index.html", "photoelectric?threshold=arrival&teach=1&ask=uv")
                            } label: {
                                Label(ja ? "光電管・授業の6問" : "雙光電管 · 課堂六問", systemImage: "lightbulb")
                            }
                        } label: {
                            Label(ja ? "授業の実演" : "教師演示", systemImage: "person.crop.rectangle")
                        }
                        destination("關卡挑戰", "チャレンジ", "flag.checkered", "duo/index.html")
                        destination("自訂實驗室", "実験を作る", "slider.horizontal.3", "lab.html")
                        Divider()
                        Button { browser.printPage() } label: {
                            Label(ja ? "プリント" : "列印", systemImage: "printer")
                        }
                        .keyboardShortcut("p", modifiers: .command)
                        Button { browser.retry() } label: {
                            Label(ja ? "再読み込み" : "重新載入", systemImage: "arrow.clockwise")
                        }
                        .keyboardShortcut("r", modifiers: .command)
                        destination("使用授權", "ライセンス", "doc.plaintext", "licensing.html")
                    } label: {
                        Label(ja ? "実験室メニュー" : "實驗室選單", systemImage: "ellipsis.circle")
                    }
                }
            }
        }
        .onAppear { browser.start() }
        .sheet(isPresented: $openingLesson) {
            LessonLink(site: browser.site, japanese: ja) { browser.open($0) }
        }
        .onChange(of: browser.download) { _, file in if file != nil { exporting = true } }
        .fileExporter(isPresented: $exporting, document: browser.download.map(ExportDocument.init),
                      contentTypes: [exportType], defaultFilename: browser.download?.name) { result in
            browser.download = nil
            if case .failure(let error) = result { browser.issue = error.localizedDescription }
        } onCancellation: { browser.download = nil }
        .alert(ja ? "実験室" : "物理實驗室", isPresented: Binding(
            get: { browser.issue != nil }, set: { if !$0 { browser.issue = nil } }
        )) {
            Button(ja ? "OK" : "確定", role: .cancel) {}
        } message: { Text(browser.issue ?? "") }
    }

    private func destination(_ zh: String, _ jp: String, _ symbol: String, _ path: String, _ fragment: String? = nil) -> some View {
        Button { browser.go(path, fragment: fragment) } label: { Label(ja ? jp : zh, systemImage: symbol) }
    }
}

import Foundation

/// Only the local copy of our published HTML can become an application page.
/// Keep shares and bookmarks independent of the sandbox's random install path.
struct LabSite {
    static let publicHost = "senior-science.vercel.app"
    let root: URL

    init(root: URL) {
        self.root = root.standardizedFileURL.resolvingSymlinksInPath()
    }

    static func bundled() -> LabSite {
        LabSite(root: (Bundle.main.resourceURL ?? Bundle.main.bundleURL)
            .appendingPathComponent("Site", isDirectory: true))
    }

    func relativePath(_ url: URL) -> String? {
        guard url.isFileURL, url.host?.isEmpty != false, url.user == nil,
              url.password == nil, url.port == nil else { return nil }
        let prefix = root.path + "/"
        let path = url.standardizedFileURL.resolvingSymlinksInPath().path
        guard path.hasPrefix(prefix), path.hasSuffix(".html"),
              FileManager.default.isReadableFile(atPath: path) else { return nil }
        return String(path.dropFirst(prefix.count))
    }

    func page(_ path: String, like source: URL? = nil) -> URL? {
        let page = root.appendingPathComponent(path)
        guard relativePath(page) == path,
              var result = URLComponents(url: page, resolvingAgainstBaseURL: false) else { return nil }
        if let source, let parts = URLComponents(url: source, resolvingAgainstBaseURL: false) {
            result.percentEncodedQuery = parts.percentEncodedQuery
            result.percentEncodedFragment = parts.percentEncodedFragment
        }
        return result.url
    }

    func local(_ url: URL) -> URL? {
        if url.isFileURL {
            guard let path = relativePath(url) else { return nil }
            return page(path, like: url)
        }
        guard url.scheme == "https", url.host == Self.publicHost,
              url.user == nil, url.password == nil, url.port == nil else { return nil }
        var path = String(url.path(percentEncoded: false).dropFirst())
        if ["ja", "duo", "ja/duo"].contains(path) { path += "/" }
        if path.isEmpty || path.hasSuffix("/") { path += "index.html" }
        return page(path, like: url)
    }

    /// Accept an explicitly pasted classroom link. The web view still loads
    /// its signed local file, even if Wi-Fi is disabled.
    func lessonLink(_ text: String) -> URL? {
        let raw = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !raw.isEmpty, raw.utf8.count <= 64 * 1024,
              raw.rangeOfCharacter(from: .controlCharacters) == nil,
              let url = URL(string: raw), url.scheme == "https",
              let destination = local(url) else { return nil }
        return destination
    }

    func publicLink(for url: URL) -> URL? {
        guard var parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
              var path = relativePath(url) else { return nil }
        if path.hasSuffix("index.html") {
            path.removeLast("index.html".count)
        }
        parts.scheme = "https"
        parts.host = Self.publicHost
        parts.path = "/" + path
        return parts.url
    }
}

/// Files created by the classroom tools are documents, never navigable pages.
struct LabExport: Equatable {
    static let byteLimit = 25 * 1024 * 1024
    static let extensions = ["json", "csv", "png", "html", "txt"]
    let name: String
    let data: Data

    init?(name: String, encoded: String) {
        guard !name.isEmpty, !name.hasPrefix("."), name.utf8.count <= 200,
              name.rangeOfCharacter(from: CharacterSet(charactersIn: "/\\:").union(.controlCharacters)) == nil,
              Self.extensions.contains((name as NSString).pathExtension.lowercased()),
              encoded.utf8.count <= (Self.byteLimit + 2) / 3 * 4,
              let data = Data(base64Encoded: encoded), data.count <= Self.byteLimit else { return nil }
        self.name = name
        self.data = data
    }
}

// From the repository root:
// swiftc native/Threshold/Sources/ThresholdMark.swift tools/render-threshold-icon.swift -o /tmp/threshold-icon
// /tmp/threshold-icon
import SwiftUI
import AppKit

@main
struct RenderThresholdIcon {
    enum Failure: Error { case missingBitmap }
    @MainActor static func main() throws {
        let directory = URL(fileURLWithPath:"native/Threshold/Sources/Assets.xcassets/AppIcon.appiconset")
        for size in [16, 32, 128, 256, 512] {
            for scale in [1, 2] {
                let extent = CGFloat(size*scale)
                let scene = ThresholdMark(tile:true).frame(width:extent, height:extent)
                let renderer = ImageRenderer(content:scene)
                guard let cg = renderer.cgImage,
                      let png = NSBitmapImageRep(cgImage:cg).representation(using:.png, properties:[:]) else {
                    throw Failure.missingBitmap
                }
                try png.write(to:directory.appendingPathComponent("Icon-\(size)-\(scale).png"))
            }
        }
    }
}

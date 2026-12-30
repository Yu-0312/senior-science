import SwiftUI
import UniformTypeIdentifiers

/// An explicit export. No file or temporary image is created by previewing a report.
struct ReportPDF: FileDocument {
    static var readableContentTypes: [UTType] { [.pdf] }
    let data: Data

    init(data: Data) { self.data=data }

    @MainActor init?(lab: DarkMeter) {
        guard lab.reportAvailable, let data = FieldPaper(lab:lab).make() else { return nil }
        self.data=data
    }

    init(configuration: ReadConfiguration) throws {
        guard let bytes=configuration.file.regularFileContents else {
            throw CocoaError(.fileReadCorruptFile)
        }
        data=bytes
    }

    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        FileWrapper(regularFileWithContents:data)
    }
}

/// Print on white paper, with real text and two different marker shapes.
/// The saved evidence supplies the instants even if the replay has moved.
@MainActor
private struct FieldPaper {
    let lab: DarkMeter
    private let ink=NSColor(srgbRed:0.055,green:0.13,blue:0.2,alpha:1)
    private let muted=NSColor(srgbRed:0.26,green:0.34,blue:0.41,alpha:1)
    private let teal=NSColor(srgbRed:0,green:0.38,blue:0.39,alpha:1)
    private let burnt=NSColor(srgbRed:0.66,green:0.24,blue:0.05,alpha:1)
    private let hair=NSColor(srgbRed:0.8,green:0.85,blue:0.86,alpha:1)
    private let page=CGRect(x:0,y:0,width:595,height:842)
    private let inset: CGFloat=42
    private var width: CGFloat { page.width-2*inset }

    private func line(_ from: CGPoint, _ to: CGPoint, _ color: NSColor, _ weight: CGFloat=1) {
        let path=NSBezierPath()
        path.move(to:from)
        path.line(to:to)
        path.lineWidth=weight
        color.setStroke()
        path.stroke()
    }

    private func string(_ text: String, _ size: CGFloat, _ color: NSColor,
                        weight: NSFont.Weight = .regular, mono: Bool=false) -> NSAttributedString {
        let font = mono ? NSFont.monospacedSystemFont(ofSize:size,weight:weight) :
            NSFont.systemFont(ofSize:size,weight:weight)
        return NSAttributedString(string:text,attributes:[.font:font,.foregroundColor:color])
    }

    private func label(_ text:String, at x:CGFloat, _ y:CGFloat, size:CGFloat=11, color:NSColor?=nil,
                       emphasized:Bool=false, mono:Bool=false, align:CGFloat=0) {
        let title=string(text,size,color ?? ink,weight:emphasized ? .semibold:.regular,mono:mono)
        title.draw(at:CGPoint(x:x-align*title.size().width,y:y))
    }

    private func band(_ y:CGFloat) {
        line(CGPoint(x:inset,y:y),CGPoint(x:inset+width,y:y),hair)
    }

    private func start(_ number:Int, in cg:CGContext) {
        cg.beginPDFPage(nil)
        cg.saveGState()
        cg.translateBy(x:0,y:page.height)
        cg.scaleBy(x:1,y:-1)
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current=NSGraphicsContext(cgContext:cg,flipped:true)
        label("THRESHOLD    /    FIELD NOTES",at:inset,34,size:10,color:teal,emphasized:true,mono:true)
        label("THE DARK METER",at:page.width-inset,34,size:10,color:muted,mono:true,align:1)
        band(57)
        band(786)
        label("Simulated readings  ·  Flight paths are model predictions.",at:inset,797,size:10,color:muted)
        label(String(format:"%02d",number),at:page.width-inset,797,size:10,color:muted,mono:true,align:1)
    }

    private func end(_ cg:CGContext) {
        NSGraphicsContext.restoreGraphicsState()
        cg.restoreGState()
        cg.endPDFPage()
    }

    private func mark(_ p:CGPoint, outbound:Bool) {
        let box=CGRect(x:p.x-3.6,y:p.y-3.6,width:7.2,height:7.2)
        let path=outbound ? NSBezierPath(ovalIn:box):NSBezierPath(rect:box)
        NSColor.white.setStroke()
        path.lineWidth=1.6
        path.stroke()
        (outbound ? teal:burnt).setFill()
        path.fill()
    }

    /// Horizontal time, vertical displacement. Keep the full return visible at
    /// 1/99 and distinguish the neighboring 49/51 stops without moving either.
    private func plot(_ note: DarkMeter.Passes) {
        let flight=lab.openingFlight
        let box=CGRect(x:inset+36,y:230,width:width-48,height:130)
        func location(_ fraction:Double,_ gap:Double)->CGPoint {
            CGPoint(x:box.minX+fraction*box.width,y:box.maxY-gap*2*box.height)
        }
        label("One position, two instants",at:inset,72,size:24,emphasized:true)
        label("Can a dark meter tell us whether an electron left the plate?",at:inset,110,size:12.5)
        label("Tube \(note.source.rawValue)  /  460 nm at 1×  /  0.80 V",at:inset,148,size:13,emphasized:true)
        label("MODEL",at:inset+width,149,size:11,color:teal,emphasized:true,mono:true,align:1)
        label("Distance across the gap",at:inset,186,size:11,color:muted)
        for gap in [0,25,50] {
            let y=location(0,Double(gap)/100).y
            line(CGPoint(x:box.minX,y:y),CGPoint(x:box.maxX,y:y),gap == 0 ? muted:hair)
            label("\(gap)%",at:box.minX-9,y-6,size:10,color:muted,mono:true,align:1)
        }
        for t in [0,25,50,75,100] {
            let x=location(Double(t)/100,0).x
            label("\(t)%",at:x,box.maxY+9,size:10,color:muted,mono:true,align:0.5)
        }
        label("Elapsed flight time",at:box.midX,394,size:11,color:muted,align:0.5)
        let early=location(Double(note.out)/100,note.position)
        let late=location(Double(note.back)/100,note.position)
        line(early,late,muted,0.75)
        for point in [early,late] {
            line(point,CGPoint(x:point.x,y:box.maxY),muted,0.7)
        }
        for outgoing in [true,false] {
            let path=NSBezierPath()
            for i in 0...100 {
                let t = (outgoing ? 0:0.5)+Double(i)/200
                let p = location(t,flight.position(t))
                if i==0 { path.move(to:p) } else { path.line(to:p) }
            }
            let color=outgoing ? teal:burnt
            color.setStroke()
            path.lineWidth=2
            if !outgoing { path.setLineDash([5,2],count:2,phase:0) }
            path.stroke()
            mark(outgoing ? early:late,outbound:outgoing)
            mark(CGPoint(x:outgoing ? inset+5:inset+width-5,y:436),outbound:outgoing)
        }
        label("\(note.out)%   Outbound",at:inset+18,428,size:12,color:teal,emphasized:true)
        label("\(note.back)%   Returning",at:inset+width-18,428,size:12,color:burnt,emphasized:true,align:1)
        label("Turn at 50%",at:page.midX,428,color:muted,align:0.5)
        label("Both passes   /   \(note.distance) of the gap   /   \(note.energy) of kinetic energy",
              at:inset,464,size:12,emphasized:true)
        band(500)
    }

    /// Rebuild the light pattern and four receiver frames from the frozen
    /// note. Keep square pixels and all five frames on a single sheet.
    private func signal(_ message:LightMessage.Note, y:CGFloat) {
        guard let first=message.frames.first else { return }
        let labels=["Sent"]+message.frames.map(\.row.voltage)
        let bitmaps=[first.violet]+message.frames.map(\.received)
        let step:CGFloat=10
        for (j,bits) in bitmaps.enumerated() {
            let center=inset+width*CGFloat(2*j+1)/CGFloat(2*bitmaps.count)
            label(labels[j],at:center,y,size:10,color:j==0 ? teal:ink,emphasized:true,mono:true,align:0.5)
            for i in 0..<64 {
                let x=center+step*CGFloat(i%8-4)
                let top=y+21+step*CGFloat(i/8)
                let on=bits & (UInt64(1)<<i) != 0
                if j==0 {
                    label(on ? "◆":"·",at:x+5,top-1,size:10,color:on ? teal:muted,mono:true,align:0.5)
                } else {
                    let pixel=NSBezierPath(rect:CGRect(x:x+1,y:top+1,width:8,height:8))
                    (on ? ink:hair).setFill()
                    pixel.fill()
                }
            }
        }
        label("Diamond = violet pulse. Dark square = receiver on.",at:inset,y+113,size:10,color:muted)
    }

    func make() -> Data? {
        let bytes=NSMutableData()
        var bounds=page
        let metadata=[kCGPDFContextTitle:"Threshold • The dark meter"] as CFDictionary
        guard let output=CGDataConsumer(data:bytes),let cg=CGContext(consumer:output,mediaBox:&bounds,metadata) else { return nil }
        var pageNumber=1
        start(pageNumber,in:cg)
        var y:CGFloat=76
        if let note=lab.evidence {
            plot(note)
            y=516
        }
        label("Observation log",at:inset,y,size:16,emphasized:true)
        y+=31
        let options:NSString.DrawingOptions=[.usesLineFragmentOrigin,.usesFontLeading]
        // Only the heading is replaced. Every recorded line, including the
        // original comparison and any later signal grid, remains selectable.
        let message=lab.prediction == nil ? nil:lab.messageNote
        let lines=lab.report.split(separator:"\n").dropFirst().dropLast(message?.pixels.count ?? 0)
        let noteLines=message?.summary.split(separator:"\n").count ?? 0
        for (i,row) in lines.enumerated() {
            let shot=i<lab.shots.count
            let entry=string(String(row),shot ? 10.5:11,ink,mono:shot)
            let h=ceil(entry.boundingRect(with:.init(width:width,height:1000),options:options).height)+1
            let startsMessage=i==lines.count-noteLines
            let required=startsMessage ? 136+CGFloat(noteLines)*22:h
            if y+required>770 {
                end(cg)
                pageNumber+=1
                start(pageNumber,in:cg)
                label("Observation log   /   continued",at:inset,76,size:14,emphasized:true)
                y=106
            }
            entry.draw(with:CGRect(x:inset,y:y,width:width,height:h),options:options)
            y+=h+5
        }
        if let message { signal(message,y:y+9) }
        end(cg)
        cg.closePDF()
        return bytes.length>0 ? bytes as Data:nil
    }
}

import SwiftUI

struct LibraryGuide:View {
    @Environment(\.dismiss) private var dismiss

    private func row(_ icon:String,_ heading:String,_ body:String,tint:Color = .sea)->some View {
        HStack(alignment:.top,spacing:16) {
            Image(systemName:icon).font(.system(size:17,weight:.medium))
                .foregroundStyle(tint).frame(width:34,height:34)
                .background(tint.opacity(0.10),in:RoundedRectangle(cornerRadius:10))
                .accessibilityHidden(true)
            VStack(alignment:.leading,spacing:5) {
                Text(heading).foregroundStyle(.white).font(.system(size:16,weight:.semibold)).accessibilityAddTraits(.isHeader)
                Text(body).font(.system(size:14)).foregroundStyle(Color.secondaryInk)
                    .fixedSize(horizontal:false,vertical:true).lineSpacing(2)
            }.frame(maxWidth:.infinity,alignment:.leading)
        }
    }
    var body:some View {
        VStack(spacing:0) {
            HStack{
                ThresholdMark().frame(width:40,height:40).accessibilityHidden(true)
                VStack(alignment:.leading,spacing:2) {
                    Text("Threshold").font(.title2.bold()).accessibilityAddTraits(.isHeader)
                    Text("226 experiments   ·   12 topics   ·   Offline").foregroundStyle(Color.secondaryInk)
                }
                Spacer()
                Button("Done"){dismiss()}.buttonStyle(BenchButtonStyle(primary:true))
                    .keyboardShortcut(.cancelAction)
            }.padding(19)
            Divider()
            ScrollView {
                VStack(alignment:.leading,spacing:21) {
                    row("timer","Only three minutes?",
                        "Start Threshold. Two meters look identical after one pulse. Change the braking voltage and try again. Is a zero reading enough to tell you whether an electron escaped?",tint:.amber)
                    row("viewfinder","Explore an instrument",
                        "Search by name, topic or three-digit number. In Explore, drag a mint handle or use the controls below. Drag the background to rotate. A preview becomes a reading only when you record it.")
                    row("pencil.and.ruler","Test your prediction",
                        "Challenge hides new readings. Try writing a prediction before the first one. Pin a baseline, compare measurements and use them to draw a model. A hint and your last attempt stay available while you revise.")
                    row("person.and.background.dotted","Set up a class",
                        "Choose Teach. On any card, First gives one observation, Compare provides enough evidence and Draw opens a question for the class. Save a blank worksheet with ⌘S. Demonstrations keep your own work separate.",tint:Color(rgb:0xa5caff))
                    row("book.closed","Come back to your work",
                        "Open My work to resume a notebook on this Mac. Your prediction, readings, drawing and explanation stay on this device. Each reset clears one run. Other people using this account can also see its notebooks. A PDF is a separate copy.")
                    row("square.and.arrow.up","Keep your evidence",
                        "In an experiment, use ⌘S to save a notebook. The featured story keeps its session in memory. After solving the replay, open My evidence and save the report before quitting.",tint:.amber)
                    Divider()
                    Text("About the lab").font(.headline).accessibilityAddTraits(.isHeader)
                    Text("Instruments simulate idealized situations. Animations illustrate changes in a model. Use the displayed measurements for calculations. This app uses no network services.")
                    Text("The English lessons and illustrations adapt Physics Lab, Taiwan Secondary Physics by Yu-0312. The educational material is shared under CC BY-NC-SA 4.0. The original project reserves rights to its code and identity. The implementation, translations, artwork and tests were developed with substantial AI assistance.")
                    Text("github.com/Yu-0312/senior-science\ncreativecommons.org/licenses/by-nc-sa/4.0/")
                        .foregroundStyle(Color.sea).textSelection(.enabled)
                }.foregroundStyle(Color.secondaryInk)
                .padding(24).frame(maxWidth:.infinity,alignment:.leading)
            }
        }.frame(width:592,height:506)
        .background(Color(rgb:0x0e1c2a)).foregroundStyle(.white)
    }
}

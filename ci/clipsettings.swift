/// What the clip tools changed. The recording itself is never touched.
struct ClipSettings: Codable, Hashable {
    var skip: Double = 0        // seconds cut from the start of the recording
    var gainDb: Double = 0
    var transpose: Double = 0   // semitones
    var speed: Double = 1
    var fadeIn: Double = 0      // seconds
    var fadeOut: Double = 0
    var reverse = false
    var normalize = false
    var denoise = false
}


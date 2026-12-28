import Foundation
import Vision
import ImageIO

struct Input: Decodable { let file: String; let pixels: Bool? }
struct TextRegion: Encodable {
    let text: String
    let confidence: Float
    let x: Double
    let y: Double
    let width: Double
    let height: Double
}
struct Result: Encodable { let width: Int; let height: Int; let regions: [TextRegion] }

do {
    let input = try JSONDecoder().decode(Input.self, from: FileHandle.standardInput.readDataToEndOfFile())
    guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: input.file) as CFURL, nil) else {
        throw NSError(domain: "FontEngine", code: 1, userInfo: [NSLocalizedDescriptionKey: "Unable to decode image"])
    }
    let options: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true,
                                    kCGImageSourceCreateThumbnailWithTransform: true,
                                    kCGImageSourceThumbnailMaxPixelSize: input.pixels == true ? 1400 : 4096]
    guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else {
        throw NSError(domain: "FontEngine", code: 2, userInfo: [NSLocalizedDescriptionKey: "Unable to read oriented image"])
    }
    if input.pixels == true {
        let stride = image.width * 4
        var bytes = Data(repeating: 0, count: stride * image.height)
        let ok = bytes.withUnsafeMutableBytes { raw -> Bool in
            guard let context = CGContext(data: raw.baseAddress, width: image.width, height: image.height,
                bitsPerComponent: 8, bytesPerRow: stride, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue) else { return false }
            context.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
            return true
        }
        guard ok else { throw NSError(domain: "FontEngine", code: 3) }
        let result: [String: Any] = ["width": image.width, "height": image.height, "rgba": bytes.base64EncodedString()]
        FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject: result))
        exit(0)
    }
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.recognitionLanguages = ["zh-Hans", "zh-Hant", "en-US"]
    request.usesLanguageCorrection = false
    request.minimumTextHeight = 0.008
    try VNImageRequestHandler(cgImage: image).perform([request])
    let regions = (request.results ?? []).compactMap { observation -> TextRegion? in
        guard let candidate = observation.topCandidates(1).first else { return nil }
        let box = observation.boundingBox
        return TextRegion(text: candidate.string, confidence: candidate.confidence,
                          x: box.minX, y: 1 - box.maxY, width: box.width, height: box.height)
    }
    let output = Result(width: image.width, height: image.height, regions: regions)
    FileHandle.standardOutput.write(try JSONEncoder().encode(output))
} catch {
    FileHandle.standardError.write(Data((error.localizedDescription + "\n").utf8))
    exit(1)
}

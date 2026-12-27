import Foundation
import CoreText
import CoreGraphics

struct Request: Decodable {
    let font: String
    let characters: [String]
}
struct Response: Encodable {
    let font: String
    let masks: [String: [UInt8]]
    let missing: [String]
}

do {
    let input = FileHandle.standardInput.readDataToEndOfFile()
    let request = try JSONDecoder().decode(Request.self, from: input)
    let font = CTFontCreateWithName(request.font as CFString, 72, nil)
    let resolved = CTFontCopyPostScriptName(font) as String
    // CoreText can silently substitute an unknown family.
    let family = CTFontCopyFamilyName(font) as String
    let full = CTFontCopyFullName(font) as String
    guard [resolved, family, full].contains(where: { $0.caseInsensitiveCompare(request.font) == .orderedSame }) else {
        throw NSError(domain: "FontEngine", code: 1, userInfo: [NSLocalizedDescriptionKey: "Requested font is unavailable: " + request.font])
    }
    var masks: [String: [UInt8]] = [:]
    var missing: [String] = []
    for character in Set(request.characters) {
        let units = Array(character.utf16)
        var glyphs = [CGGlyph](repeating: 0, count: units.count)
        guard CTFontGetGlyphsForCharacters(font, units, &glyphs, units.count), glyphs.first != 0 else {
            missing.append(character)
            continue
        }
        let line = CTLineCreateWithAttributedString(NSAttributedString(
            string: character,
            attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font,
                         NSAttributedString.Key(kCTForegroundColorFromContextAttributeName as String): true]
        ))
        let rect = CTLineGetBoundsWithOptions(line, .useGlyphPathBounds)
        var pixels = [UInt8](repeating: 0, count: 96 * 96)
        pixels.withUnsafeMutableBytes { bytes in
            let ctx = CGContext(data: bytes.baseAddress, width: 96, height: 96, bitsPerComponent: 8,
                                bytesPerRow: 96, space: CGColorSpaceCreateDeviceGray(),
                                bitmapInfo: CGImageAlphaInfo.none.rawValue)!
            ctx.setFillColor(gray: 1, alpha: 1)
            let origin = CGPoint(x: (96 - rect.width) / 2 - rect.minX,
                                 y: (96 - rect.height) / 2 - rect.minY)
            ctx.textPosition = origin
            CTLineDraw(line, ctx)
        }
        masks[character] = pixels
    }
    let response = Response(font: resolved, masks: masks, missing: missing)
    FileHandle.standardOutput.write(try JSONEncoder().encode(response))
} catch {
    FileHandle.standardError.write(Data((error.localizedDescription + "\n").utf8))
    exit(1)
}

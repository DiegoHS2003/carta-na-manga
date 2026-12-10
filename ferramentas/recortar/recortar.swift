// Recorta o jogador da foto (tira o fundo) e enquadra todos no MESMO padrão:
// a cabeça fica sempre do mesmo tamanho e na mesma altura, como figurinha.
// Usa só recursos nativos do macOS (Vision + Core Image), sem baixar nada.
//
// Uso: recortar <pasta-de-entrada> <pasta-de-saida>
//   Lê .jpg/.jpeg/.png/.webp da entrada e grava PNG transparente 400x500 na saída.
import AppKit
import CoreImage
import Foundation
import Vision

let OUT_W: CGFloat = 400, OUT_H: CGFloat = 500

func loadCI(_ url: URL) -> CIImage? {
    guard let img = CIImage(contentsOf: url, options: [.applyOrientationProperty: true]) else { return nil }
    return img
}

/// Máscara da pessoa (branco = pessoa) no tamanho da imagem.
func personMask(_ image: CIImage) -> CIImage? {
    let req = VNGeneratePersonSegmentationRequest()
    req.qualityLevel = .accurate
    req.outputPixelFormat = kCVPixelFormatType_OneComponent8
    let handler = VNImageRequestHandler(ciImage: image, options: [:])
    do { try handler.perform([req]) } catch { return nil }
    guard let buf = req.results?.first?.pixelBuffer else { return nil }
    var mask = CIImage(cvPixelBuffer: buf)
    let sx = image.extent.width / mask.extent.width, sy = image.extent.height / mask.extent.height
    mask = mask.transformed(by: CGAffineTransform(scaleX: sx, y: sy))
    return mask
}

/// Maior rosto da foto (coordenadas em pixels, origem embaixo à esquerda) + giro da cabeça.
struct Face { let rect: CGRect; let yaw: Double; let roll: Double }
func biggestFace(_ image: CIImage) -> Face? {
    let req = VNDetectFaceRectanglesRequest()
    let handler = VNImageRequestHandler(ciImage: image, options: [:])
    try? handler.perform([req])
    let W = image.extent.width, H = image.extent.height
    guard let f = req.results?.max(by: { $0.boundingBox.width * $0.boundingBox.height < $1.boundingBox.width * $1.boundingBox.height }) else { return nil }
    let r = CGRect(x: f.boundingBox.minX * W + image.extent.minX, y: f.boundingBox.minY * H + image.extent.minY,
                   width: f.boundingBox.width * W, height: f.boundingBox.height * H)
    return Face(rect: r, yaw: f.yaw?.doubleValue ?? 0, roll: f.roll?.doubleValue ?? 0)
}

/// Correção automática de luz e cor (mesmo recurso do "Aprimorar" do app Fotos).
func autoEnhance(_ image: CIImage) -> CIImage {
    var out = image
    for filter in image.autoAdjustmentFilters(options: [.redEye: false]) {
        filter.setValue(out, forKey: kCIInputImageKey)
        if let o = filter.outputImage { out = o }
    }
    return out
}

let ctx = CIContext()

/// Padrão "busto de escalação": rosto + camisa, centralizado, cabeça sempre do mesmo tamanho e altura.
let FACE_WIDTH_RATIO: CGFloat = 2.3    // largura do recorte = 2,3x o rosto (mesmo zoom das fotos oficiais de escalação)
let HEAD_ROOM: CGFloat = 0.5           // espaço acima do rosto (em alturas de rosto), para o cabelo

func process(_ input: URL, _ output: URL) -> String {
    guard let raw = loadCI(input) else { return "erro: não abriu" }
    let image = autoEnhance(raw)
    guard let mask = personMask(image) else { return "erro: sem pessoa" }
    let clear = CIImage(color: .clear).cropped(to: image.extent)
    guard var cut = CIFilter(name: "CIBlendWithMask", parameters: [
        kCIInputImageKey: image, kCIInputBackgroundImageKey: clear, kCIInputMaskImageKey: mask,
    ])?.outputImage else { return "erro: máscara" }

    var info = "sem-rosto"
    var crop: CGRect
    if let face = biggestFace(image) {
        var f = face.rect
        // endireita cabeças inclinadas (até ~25°), girando em torno do centro do rosto
        if abs(face.roll) > 0.06 && abs(face.roll) < 0.45 {
            let c = CGPoint(x: f.midX, y: f.midY)
            let t = CGAffineTransform(translationX: c.x, y: c.y).rotated(by: CGFloat(-face.roll)).translatedBy(x: -c.x, y: -c.y)
            cut = cut.transformed(by: t)
            f = CGRect(x: c.x - f.width / 2, y: c.y - f.height / 2, width: f.width, height: f.height)
        }
        var w = f.width * FACE_WIDTH_RATIO, h = w * (OUT_H / OUT_W)
        let top = f.maxY + f.height * HEAD_ROOM
        // a foto original termina antes do enquadramento padrão (ex.: foto oficial cortada no peito)?
        // então aproxima até o fim do busto encostar na borda de baixo da carta, sem cortar a cabeça
        if top - h < image.extent.minY {
            h = top - image.extent.minY
            w = h * (OUT_W / OUT_H)
        }
        crop = CGRect(x: f.midX - w / 2, y: top - h, width: w, height: h)
        info = String(format: "yaw=%.2f\troll=%.2f\tface=%.0f\tratio=%.2f", face.yaw, face.roll, face.rect.width, w / face.rect.width)
    } else {
        let w = image.extent.width, h = w * (OUT_H / OUT_W)
        crop = CGRect(x: image.extent.minX, y: image.extent.maxY - h, width: w, height: h)
    }
    let scale = OUT_W / crop.width
    // fotos pequenas/comprimidas precisam ser AMPLIADAS: tira o ruído de compressão antes,
    // amplia com Lanczos (bem mais nítido que o bilinear) e devolve um pouco de nitidez depois
    let upscale = scale > 1.15
    var src = cut.transformed(by: CGAffineTransform(translationX: -crop.minX, y: -crop.minY))
    if upscale, let nr = CIFilter(name: "CINoiseReduction", parameters: [
        kCIInputImageKey: src, "inputNoiseLevel": 0.015, "inputSharpness": 0.5,
    ])?.outputImage { src = nr }
    var framed = CIFilter(name: "CILanczosScaleTransform", parameters: [
        kCIInputImageKey: src, kCIInputScaleKey: scale, kCIInputAspectRatioKey: 1.0,
    ])?.outputImage ?? src.transformed(by: CGAffineTransform(scaleX: scale, y: scale))
    if upscale, let us = CIFilter(name: "CIUnsharpMask", parameters: [
        kCIInputImageKey: framed, kCIInputRadiusKey: 1.4, kCIInputIntensityKey: min(0.9, 0.35 + (scale - 1) * 0.25),
    ])?.outputImage { framed = us }
    framed = framed.cropped(to: CGRect(x: 0, y: 0, width: OUT_W, height: OUT_H))
    let canvas = framed.composited(over: CIImage(color: .clear).cropped(to: CGRect(x: 0, y: 0, width: OUT_W, height: OUT_H)))
    guard let cg = ctx.createCGImage(canvas, from: CGRect(x: 0, y: 0, width: OUT_W, height: OUT_H)) else { return "erro: render" }
    let rep = NSBitmapImageRep(cgImage: cg)
    guard let png = rep.representation(using: .png, properties: [:]) else { return "erro: png" }
    do { try png.write(to: output) } catch { return "erro: gravar" }
    return "ok\t" + info
}

let args = CommandLine.arguments
guard args.count >= 3 else { print("uso: recortar <entrada> <saida> [arquivo...]"); exit(1) }
let inDir = URL(fileURLWithPath: args[1]), outDir = URL(fileURLWithPath: args[2])
try? FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)
let only = Set(args.dropFirst(3))
let files = (try? FileManager.default.contentsOfDirectory(at: inDir, includingPropertiesForKeys: nil)) ?? []
var n = 0
for f in files.sorted(by: { $0.lastPathComponent < $1.lastPathComponent }) {
    let ext = f.pathExtension.lowercased()
    guard ["jpg", "jpeg", "png", "webp"].contains(ext) else { continue }
    let key = f.deletingPathExtension().lastPathComponent
    if !only.isEmpty && !only.contains(key) { continue }
    let out = outDir.appendingPathComponent(key + ".png")
    let r = autoreleasepool { process(f, out) }
    print("\(key)\t\(r)")
    n += 1
}
print("TOTAL\t\(n)")

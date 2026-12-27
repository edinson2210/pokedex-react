// Draws USDZ files with RealityKit, the engine under the viewer of iPhones. For ar.mjs, on a Mac:
//   swiftc -O draw-usdz.swift -o draw && ./draw folder file.usdz ...
// leaves folder/file.png and says the size of each, in metres.
import AppKit
import Metal
import RealityKit

@MainActor
func draw(_ file: URL, into folder: URL) async throws {
  let side = 420
  let body = try await Entity(contentsOf: file)
  let box = body.visualBounds(relativeTo: nil)
  let renderer = try RealityRenderer()
  renderer.entities.append(body)
  let sun = DirectionalLight()
  sun.light.intensity = 4500
  sun.look(at: .zero, from: [0.5, 1, 1], relativeTo: nil)
  renderer.entities.append(sun)
  let back = DirectionalLight()
  back.light.intensity = 2200
  back.look(at: .zero, from: [-1, 0.3, 0.8], relativeTo: nil)
  renderer.entities.append(back)
  let camera = PerspectiveCamera()
  let reach = max(box.extents.x, box.extents.y, box.extents.z)
  camera.camera.fieldOfViewInDegrees = 35
  camera.camera.near = reach * 0.02
  camera.camera.far = reach * 20
  let away = reach * 0.95 + box.extents.z / 2 + reach * 0.75
  let from = box.center + SIMD3<Float>(away * 0.3, reach * 0.22, away)
  camera.look(at: box.center, from: from, relativeTo: nil)
  renderer.entities.append(camera)
  renderer.activeCamera = camera
  renderer.cameraSettings.colorBackground = .color(CGColor(red: 0.87, green: 0.89, blue: 0.91, alpha: 1))
  let device = MTLCreateSystemDefaultDevice()!
  let like = MTLTextureDescriptor.texture2DDescriptor(
    pixelFormat: .bgra8Unorm_srgb, width: side, height: side, mipmapped: false)
  like.usage = [.renderTarget, .shaderRead]
  like.storageMode = .shared
  let texture = device.makeTexture(descriptor: like)!
  let output = try RealityRenderer.CameraOutput(.singleProjection(colorTexture: texture))
  for _ in 0..<3 {
    await withCheckedContinuation { (done: CheckedContinuation<Void, Never>) in
      do { try renderer.updateAndRender(deltaTime: 0.1, cameraOutput: output, onComplete: { _ in done.resume() }) }
      catch { print(error); done.resume() }
    }
  }
  var dots = [UInt8](repeating: 0, count: side * side * 4)
  texture.getBytes(&dots, bytesPerRow: side * 4, from: MTLRegionMake2D(0, 0, side, side), mipmapLevel: 0)
  let info = CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)
  let image = CGImage(
    width: side, height: side, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: side * 4,
    space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: info,
    provider: CGDataProvider(data: Data(dots) as CFData)!, decode: nil, shouldInterpolate: false,
    intent: .defaultIntent)!
  let png = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])!
  let name = file.deletingPathExtension().lastPathComponent
  try png.write(to: folder.appendingPathComponent("\(name).png"))
  print("\(name) \(box.extents.x) \(box.extents.y) \(box.extents.z) feet \(box.min.y)")
}

let paths = CommandLine.arguments.dropFirst().map { URL(fileURLWithPath: $0) }
Task { @MainActor in
  var code: Int32 = 0
  for file in paths.dropFirst() {
    do { try await draw(file, into: paths[0]) } catch { print("\(file.lastPathComponent): \(error)"); code = 1 }
  }
  exit(code)
}
RunLoop.main.run()

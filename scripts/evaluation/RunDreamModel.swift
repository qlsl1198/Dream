import Foundation
import FoundationModels

struct Request: Decodable {
  let instructions: String
  let prompt: String
  let guided: Bool
}

struct Result: Encodable {
  let response: String?
  let error: String?
}

@main
struct RunDreamModel {
  static func main() async throws {
    let requests = try JSONDecoder().decode([Request].self, from: FileHandle.standardInput.readDataToEndOfFile())
    guard SystemLanguageModel.default.isAvailable else {
      FileHandle.standardError.write(Data("On-device model unavailable: \(SystemLanguageModel.default.availability)\n".utf8))
      exit(2)
    }

    for request in requests {
      let result: Result
      do {
        if request.guided {
          let response = try await GuidedDreamAnalysis.generate(instructions: request.instructions, prompt: request.prompt)
          result = Result(response: response, error: nil)
        } else {
          let session = LanguageModelSession(instructions: request.instructions)
          let response = try await session.respond(
            to: request.prompt,
            options: GenerationOptions(temperature: 0.6, maximumResponseTokens: 1000)
          )
          result = Result(response: response.content, error: nil)
        }
      } catch {
        result = Result(response: nil, error: String(describing: error))
      }
      let encoded = try JSONEncoder().encode(result)
      FileHandle.standardOutput.write(encoded)
      FileHandle.standardOutput.write(Data("\n".utf8))
    }
  }
}

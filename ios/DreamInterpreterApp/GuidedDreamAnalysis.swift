import Foundation
import FoundationModels

@available(iOS 26.0, macOS 26.0, *)
@Generable
struct GuidedDreamAnalysis: Encodable {
  @Guide(description: "실제 발췌에 붙은 ID. 첫 번째 관점에 가장 중요한 ID 하나.")
  var primaryEvidence: String

  @Guide(description: "첫 관점과 연결되는 다른 발췌 ID 하나. 이어지는 단서가 없으면 빈 문자열.")
  var secondaryEvidence: String

  @Guide(description: "두 장면의 관계 또는 한 장면 안에서 보이는 행동과 반응에 대한 한국어 해석 두 문장. 실제 원문 표현을 짧게 사용하고 가능한 읽기로 표현.")
  var interpretation: String

  @Guide(description: "꿈에 실제로 쓰인 행동이나 대상을 짚는 한국어 질문 한 문장. 물음표로 끝냄.")
  var question: String

  static func generate(instructions: String, prompt: String) async throws -> String {
    let session = LanguageModelSession(instructions: instructions)
    let response = try await session.respond(
      to: prompt,
      generating: Self.self,
      options: GenerationOptions(temperature: 0.2, maximumResponseTokens: 650)
    )
    return String(decoding: try JSONEncoder().encode(response.content), as: UTF8.self)
  }
}

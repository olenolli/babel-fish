// Augment Window with vendor-prefixed Web Speech API constructors
interface Window {
  SpeechRecognition?: new () => SpeechRecognition
  webkitSpeechRecognition?: new () => SpeechRecognition
}

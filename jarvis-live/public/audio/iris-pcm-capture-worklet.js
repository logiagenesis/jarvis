// Sends the mic in 30 ms blocks. Google asks for 20-40 ms chunks; upstream sent
// every 128-sample render quantum (about 375 messages a second), and resampling
// such tiny blocks to 16 kHz also dropped about 1.6% of the audio. 30 ms divides
// exactly to 480 samples at 16 kHz from both 48 kHz and 44.1 kHz.
class IrisPcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.size = Math.round(sampleRate * 0.03);
    this.block = new Float32Array(this.size);
    this.filled = 0;
  }

  process(inputs, outputs) {
    const input = inputs[0]?.[0];
    const output = outputs[0]?.[0];
    if (output) output.fill(0);
    let read = 0;
    while (input && read < input.length) {
      const count = Math.min(input.length - read, this.size - this.filled);
      this.block.set(input.subarray(read, read + count), this.filled);
      this.filled += count;
      read += count;
      if (this.filled === this.size) {
        this.port.postMessage(this.block, [this.block.buffer]);
        this.block = new Float32Array(this.size);
        this.filled = 0;
      }
    }
    return true;
  }
}

registerProcessor("iris-pcm-capture", IrisPcmCaptureProcessor);

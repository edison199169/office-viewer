/**
 * WebM/Opus capture uses the browser MediaRecorder API.
 * This Node script cannot open a capture device. It keeps any sample.webm
 * already in the demo folders and prints the browser steps.
 */
console.log('MediaRecorder is only available in a browser.');
console.log('Open either demo, record with MediaRecorder, and save the blob as apps/*/public/samples/sample.webm.');
console.log('Existing sample.webm files were left untouched.');

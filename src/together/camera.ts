/**
 * Asks for the camera once before making a code. Chrome only lists a phone's real local address (rather than a
 * private stand-in name the other phone may not be able to look up) once the page may use the camera.
 */
export async function warmCamera(): Promise<void> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    stream.getTracks().forEach((t) => t.stop());
  } catch {
    // Without the camera the code still works on most networks; scanning will ask again
  }
}

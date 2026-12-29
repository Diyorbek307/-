/** AV1 чётче при том же размере. Где его не показывают, берём H.264 */
export const videoType = (el: HTMLVideoElement) => (el.canPlayType('video/mp4; codecs="av01.0.08M.08"') ? "av1" : "h264");

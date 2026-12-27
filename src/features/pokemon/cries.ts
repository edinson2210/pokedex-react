/** Older versions of Safari cannot play the files of the cries */
export const canPlayCries = () => new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== ''

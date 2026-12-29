export interface LickNote {
    bar: number // 0 or 1
    beat: number // 0..3
    sub: 0 | 1 | 2
    string: number // 1 = high E
    fret: number
    bend: number // semitones
    vibrato: boolean
    beats: number
}

// "1.2& 3/7b2~" = bar 1, the "&" of beat 2, string 3 fret 7, bent up two
// semitones, with vibrato. "t" is the middle of the triplet.
export const LICK_NOTE = /^([12])\.([1-4])([&t]?) ([1-6])\/(\d{1,2})(?:b([12]))?(~?)$/

/** Common open tunings. Frequencies assume A4 = 440 Hz. */

export const INSTRUMENTS = {
  guitar: {
    id: "guitar",
    label: "Guitar",
    subtitle: "Standard EADGBE",
    strings: [
      { id: "e2", label: "E", detail: "6th · low E", hz: 82.41 },
      { id: "a2", label: "A", detail: "5th", hz: 110.0 },
      { id: "d3", label: "D", detail: "4th", hz: 146.83 },
      { id: "g3", label: "G", detail: "3rd", hz: 196.0 },
      { id: "b3", label: "B", detail: "2nd", hz: 246.94 },
      { id: "e4", label: "E", detail: "1st · high E", hz: 329.63 },
    ],
  },
  banjo: {
    id: "banjo",
    label: "Banjo",
    subtitle: "Open G · gDGBD",
    strings: [
      { id: "g4", label: "g", detail: "5th · drone", hz: 392.0 },
      { id: "d3", label: "D", detail: "4th", hz: 146.83 },
      { id: "g3", label: "G", detail: "3rd", hz: 196.0 },
      { id: "b3", label: "B", detail: "2nd", hz: 246.94 },
      { id: "d4", label: "D", detail: "1st", hz: 293.66 },
    ],
  },
  ukulele: {
    id: "ukulele",
    label: "Ukulele",
    subtitle: "Standard GCEA",
    strings: [
      { id: "g4", label: "G", detail: "4th", hz: 392.0 },
      { id: "c4", label: "C", detail: "3rd", hz: 261.63 },
      { id: "e4", label: "E", detail: "2nd", hz: 329.63 },
      { id: "a4", label: "A", detail: "1st", hz: 440.0 },
    ],
  },
  chromatic: {
    id: "chromatic",
    label: "Chromatic",
    subtitle: "Any note · A440",
    strings: null,
  },
};

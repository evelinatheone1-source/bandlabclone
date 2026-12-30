/** Generated from PyDevices/airwindows stubs. 528 original Airwindows DSP plug-ins. */
export interface AirwindowsParameter { id: string; default: number }
export interface AirwindowsPluginDefinition { id: string; description: string; parameters: readonly AirwindowsParameter[] }
export const AIRWINDOWS_SOURCE = "https://github.com/PyDevices/airwindows";
export const AIRWINDOWS_SOURCE_COMMIT = "7504fa18f4691e4e078c68101df44d3f00cf420f";
export const AIRWINDOWS_PLUGINS: readonly AirwindowsPluginDefinition[] = [
  {
    "id": "ADClip7",
    "description": "ADClip7 is the original Airwindows loudness maximizer/ peak control.",
    "parameters": [
      {
        "id": "boost",
        "default": 0
      },
      {
        "id": "soften",
        "default": 0.5
      },
      {
        "id": "enhance",
        "default": 0.5
      },
      {
        "id": "mode",
        "default": 0
      }
    ]
  },
  {
    "id": "ADClip8",
    "description": "ADClip8 is a stacked-up Airwindows loudenator based on ClipOnly2.",
    "parameters": [
      {
        "id": "boost",
        "default": 0
      },
      {
        "id": "ceiling",
        "default": 0.883
      },
      {
        "id": "mode",
        "default": 0
      }
    ]
  },
  {
    "id": "ADClip9",
    "description": "ADClip9 is the ClipOnly3 version of a loudenator/biggenator.",
    "parameters": [
      {
        "id": "boost",
        "default": 0
      },
      {
        "id": "match",
        "default": 0
      },
      {
        "id": "noise",
        "default": 0.7
      },
      {
        "id": "ceiling",
        "default": 0.75
      },
      {
        "id": "mode",
        "default": 0
      }
    ]
  },
  {
    "id": "ADT",
    "description": "ADT is a double short delay tap with saturation.",
    "parameters": [
      {
        "id": "headrm",
        "default": 0.5
      },
      {
        "id": "a_delay",
        "default": 0.5
      },
      {
        "id": "a_level",
        "default": 0.5
      },
      {
        "id": "b_delay",
        "default": 0.5
      },
      {
        "id": "b_level",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.5
      }
    ]
  },
  {
    "id": "AQuickVoiceClip",
    "description": "softens headset mic recordings that have been super hard clipped on capture.",
    "parameters": [
      {
        "id": "highpass",
        "default": 0.42
      }
    ]
  },
  {
    "id": "Acceleration",
    "description": "Acceleration is an acceleration limiter that tames edge, leaves brightness.",
    "parameters": [
      {
        "id": "limit",
        "default": 0.32
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Acceleration2",
    "description": "Acceleration2 is Acceleration, better! Updated for high sample rate and more extreme effect.",
    "parameters": [
      {
        "id": "limit",
        "default": 0.32
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Air",
    "description": "Air is a different bright EQ from any other. Requires 44.1K.",
    "parameters": [
      {
        "id": "p22_k_tap",
        "default": 0.5
      },
      {
        "id": "p15_k_tap",
        "default": 0.5
      },
      {
        "id": "p11_k_tap",
        "default": 0.5
      },
      {
        "id": "filters_q",
        "default": 0
      },
      {
        "id": "output_level",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Air2",
    "description": "Air2 is a different bright EQ with silk tone and high sample rate support.",
    "parameters": [
      {
        "id": "hiss",
        "default": 0.5
      },
      {
        "id": "glitter",
        "default": 0.5
      },
      {
        "id": "air",
        "default": 0.5
      },
      {
        "id": "silk",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Air3",
    "description": "creates a new form of air-band EQ based on Kalman filtering.",
    "parameters": [
      {
        "id": "air",
        "default": 0.5
      },
      {
        "id": "gnd",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Air4",
    "description": "extends Air3 with controllable high frequency limiting.",
    "parameters": [
      {
        "id": "air",
        "default": 0.5
      },
      {
        "id": "gnd",
        "default": 0.5
      },
      {
        "id": "dark_f",
        "default": 0.52
      },
      {
        "id": "ratio",
        "default": 0
      }
    ]
  },
  {
    "id": "AngleEQ",
    "description": "AngleEQ is a strange and colorful EQ.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.4
      },
      {
        "id": "low",
        "default": 0.5
      },
      {
        "id": "hi_freq",
        "default": 0.8
      },
      {
        "id": "mhi_freq",
        "default": 0.8
      },
      {
        "id": "mlo_freq",
        "default": 0.2
      },
      {
        "id": "lo_freq",
        "default": 0.2
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "AngleFilter",
    "description": "AngleFilter is the synth-style extension of AngleEQ.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "hard",
        "default": 0.5
      },
      {
        "id": "reso",
        "default": 0
      },
      {
        "id": "poles",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Apicolypse",
    "description": "Apicolypse is a re-release of my old API-style color adder, exacly as it was.",
    "parameters": [
      {
        "id": "hardns",
        "default": 0.7
      },
      {
        "id": "persnlty",
        "default": 0.333333
      },
      {
        "id": "drive",
        "default": 0.333333
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "AtmosphereBuss",
    "description": "AtmosphereBuss is Console5 processing with powerful new acoustic distance effects.",
    "parameters": [
      {
        "id": "input",
        "default": 1
      }
    ]
  },
  {
    "id": "AtmosphereChannel",
    "description": "AtmosphereChannel is Console5 processing with powerful new acoustic distance effects.",
    "parameters": [
      {
        "id": "input",
        "default": 1
      }
    ]
  },
  {
    "id": "Aura",
    "description": "Aura is a new kind of resonant lowpass EQ.",
    "parameters": [
      {
        "id": "voicing",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "AutoPan",
    "description": "AutoPan is for getting some organic stereo movement into your mix.",
    "parameters": [
      {
        "id": "rate",
        "default": 0.1
      },
      {
        "id": "phase",
        "default": 0.5
      },
      {
        "id": "wide",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "AverMatrix",
    "description": "turns averaging into a full-featured EQ.",
    "parameters": [
      {
        "id": "average",
        "default": 0
      },
      {
        "id": "depth",
        "default": 0
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Average",
    "description": "Average is a distinctive sort of lowpass filter.",
    "parameters": [
      {
        "id": "average",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Balanced",
    "description": "lets you run an XLR input into a stereo input, sum it to mono, and use it.",
    "parameters": [
      {
        "id": "bit_shift",
        "default": 0
      }
    ]
  },
  {
    "id": "BassAmp",
    "description": "BassAmp is an old plugin with new tweaks, that gives some bass guitar tones.",
    "parameters": [
      {
        "id": "high",
        "default": 0.75
      },
      {
        "id": "dry",
        "default": 0
      },
      {
        "id": "dub",
        "default": 0.75
      },
      {
        "id": "sub",
        "default": 0
      }
    ]
  },
  {
    "id": "BassDrive",
    "description": "BassDrive is an old secret weapon, like a kind of bass amp.",
    "parameters": [
      {
        "id": "presnce",
        "default": 0.5
      },
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "low",
        "default": 0.5
      },
      {
        "id": "drive",
        "default": 0.5
      }
    ]
  },
  {
    "id": "BassKit",
    "description": "BassKit is centered bass reinforcement with subs fill. Clean and controllable.",
    "parameters": [
      {
        "id": "drive",
        "default": 0.5
      },
      {
        "id": "voicing",
        "default": 0.5
      },
      {
        "id": "bass_out",
        "default": 0.5
      },
      {
        "id": "sub_out",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Baxandall",
    "description": "Baxandall is a killer general-purpose EQ.",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Baxandall2",
    "description": "Baxandall2 is Baxandall, extended and made more powerful.",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Baxandall3",
    "description": "Baxandall3 is for new tone colors.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Beam",
    "description": "Beam is a wordlength reducer that tries to heighten sonority.",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "focus",
        "default": 0.5
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "BezEQ",
    "description": "BezEQ is a strange, alien three-band shelving EQ.",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "x",
        "default": 0.618
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "x_2",
        "default": 0.382
      },
      {
        "id": "bass",
        "default": 0.5
      }
    ]
  },
  {
    "id": "BezEQ2",
    "description": "BezEQ2 is a unique, subtle three-band shelving EQ.",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "x",
        "default": 0.75
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "x_2",
        "default": 0.25
      },
      {
        "id": "bass",
        "default": 0.5
      }
    ]
  },
  {
    "id": "BezEQ3",
    "description": "refines the concept into four vivid, unified bands.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "high_f",
        "default": 0.5
      },
      {
        "id": "hmid_f",
        "default": 0.5
      },
      {
        "id": "lmid_f",
        "default": 0.5
      },
      {
        "id": "bass_f",
        "default": 0.5
      }
    ]
  },
  {
    "id": "BezEQ4",
    "description": "Airwindows BezEQ4.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "high_f",
        "default": 0.5
      },
      {
        "id": "hmid_f",
        "default": 0.5
      },
      {
        "id": "lmid_f",
        "default": 0.5
      },
      {
        "id": "bass_f",
        "default": 0.5
      }
    ]
  },
  {
    "id": "BeziComp",
    "description": "BeziComp is a radical compressor that eliminates aliasing!",
    "parameters": [
      {
        "id": "comp",
        "default": 0.5
      },
      {
        "id": "speed",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "BigAmp",
    "description": "BigAmp is a very flexible amplike thing with a taste for the bizarre.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "tone",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.8
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Biquad",
    "description": "Biquad is the Airwindows implementation of a biquad filter.",
    "parameters": [
      {
        "id": "type",
        "default": 1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "q",
        "default": 0.5
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Biquad2",
    "description": "Biquad2 is the Airwindows biquad filter that's more sweepable and synthy.",
    "parameters": [
      {
        "id": "type",
        "default": 1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "q",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "BiquadDouble",
    "description": "BiquadDouble is a handy Airwindows cascaded biquad filter: steeper roll-off before resonance.",
    "parameters": [
      {
        "id": "type",
        "default": 1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "q",
        "default": 0.5
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "BiquadHiLo",
    "description": "BiquadHiLo is the highpass and lowpass filter in ConsoleX.",
    "parameters": [
      {
        "id": "highpas",
        "default": 0
      },
      {
        "id": "lowpass",
        "default": 0
      }
    ]
  },
  {
    "id": "BiquadNonLin",
    "description": "BiquadNonLin is Capacitor2, but for biquad filtering.",
    "parameters": [
      {
        "id": "type",
        "default": 0
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "q",
        "default": 0.7071
      },
      {
        "id": "non_lin",
        "default": 0
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "BiquadOneHalf",
    "description": "BiquadOneHalf is an interleaved biquad filter like Biquad.",
    "parameters": [
      {
        "id": "type",
        "default": 0
      },
      {
        "id": "freq",
        "default": 0
      },
      {
        "id": "q",
        "default": 0
      },
      {
        "id": "inv_wet",
        "default": 0
      }
    ]
  },
  {
    "id": "BiquadPlus",
    "description": "BiquadPlus is Biquad plus zipper noise suppression! For twiddling the controls.",
    "parameters": [
      {
        "id": "type",
        "default": 1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "q",
        "default": 0.5
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "BiquadStack",
    "description": "BiquadStack is a way of making a parametric EQ out of stacked biquad filters.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "level",
        "default": 0.5
      },
      {
        "id": "reso",
        "default": 0.5
      }
    ]
  },
  {
    "id": "BiquadTriple",
    "description": "BiquadTriple is a handy Airwindows cascaded biquad filter: steeper roll-off before resonance.",
    "parameters": [
      {
        "id": "type",
        "default": 1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "q",
        "default": 0.5
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "BitDualPan",
    "description": "BitDualPan is dual pan that's almost BitShiftGain.",
    "parameters": [
      {
        "id": "l_vol",
        "default": 0.5
      },
      {
        "id": "l_pan",
        "default": 0
      },
      {
        "id": "r_vol",
        "default": 0.5
      },
      {
        "id": "r_pan",
        "default": 1
      }
    ]
  },
  {
    "id": "BitGlitter",
    "description": "BitGlitter is an old-sampler style digital lo-fi plugin.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "glitter",
        "default": 0
      },
      {
        "id": "output",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "BitShiftGain",
    "description": "BitShiftGain is the ‘One Weird Trick’ perfect boost/pad, but in 6db increments ONLY.",
    "parameters": [
      {
        "id": "bit_shift",
        "default": 0.5
      }
    ]
  },
  {
    "id": "BitShiftPan",
    "description": "gives you a gain and a pan control that are ONLY done using bit shifts.",
    "parameters": [
      {
        "id": "vol",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Bite",
    "description": "Bite is an unusual edge-maker.",
    "parameters": [
      {
        "id": "bite",
        "default": 0.5
      },
      {
        "id": "output_level",
        "default": 1
      }
    ]
  },
  {
    "id": "BlockParty",
    "description": "BlockParty is like a moderately saturated analog limiter.",
    "parameters": [
      {
        "id": "pound",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "BrassRider",
    "description": "BrassRider is One Weird Trick for drum overheads in metal!",
    "parameters": [
      {
        "id": "thresh",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0
      }
    ]
  },
  {
    "id": "BrightAmbience",
    "description": "BrightAmbience is a plugin for very bright gated reverbs.",
    "parameters": [
      {
        "id": "dry_wet",
        "default": 0
      },
      {
        "id": "sustain",
        "default": 0
      },
      {
        "id": "decay",
        "default": 0
      }
    ]
  },
  {
    "id": "BrightAmbience2",
    "description": "BrightAmbience2 is more BrightAmbience with better tone and more slapbacky effects.",
    "parameters": [
      {
        "id": "start",
        "default": 0.2
      },
      {
        "id": "length",
        "default": 0.2
      },
      {
        "id": "feedbck",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "BrightAmbience3",
    "description": "adds undersampling for high sample rates, and better feedback.",
    "parameters": [
      {
        "id": "start",
        "default": 1
      },
      {
        "id": "length",
        "default": 0
      },
      {
        "id": "feedback",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "BuildATPDF",
    "description": "BuildATPDF is a dither-making toolkit.",
    "parameters": [
      {
        "id": "first",
        "default": 0.5
      },
      {
        "id": "second",
        "default": 0.5
      },
      {
        "id": "third",
        "default": 0.5
      },
      {
        "id": "fourth",
        "default": 0.5
      },
      {
        "id": "fifth",
        "default": 0.5
      },
      {
        "id": "sixth",
        "default": 0.5
      },
      {
        "id": "seventh",
        "default": 0.5
      },
      {
        "id": "eighth",
        "default": 0.5
      },
      {
        "id": "ninth",
        "default": 0.5
      },
      {
        "id": "tenth",
        "default": 0.5
      }
    ]
  },
  {
    "id": "BussColors4",
    "description": "BussColors4 is the Airwindows console emulations, now working up to 192K correctly.",
    "parameters": [
      {
        "id": "color",
        "default": 0
      },
      {
        "id": "input_trim",
        "default": 0.5
      },
      {
        "id": "output_trim",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "ButterComp",
    "description": "ButterComp is my softest, smoothest compressor.",
    "parameters": [
      {
        "id": "compress",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "ButterComp2",
    "description": "ButterComp2 is improved ButterComp with an output control and sound upgrades.",
    "parameters": [
      {
        "id": "compress",
        "default": 0
      },
      {
        "id": "output",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "C5RawBuss",
    "description": "C5RawBuss is the original Console5 algorithm, with optional very gentle DC suppression.",
    "parameters": [
      {
        "id": "center",
        "default": 0
      }
    ]
  },
  {
    "id": "C5RawChannel",
    "description": "C5RawChannel is the original Console5 algorithm, with optional very gentle DC suppression.",
    "parameters": [
      {
        "id": "center",
        "default": 0
      }
    ]
  },
  {
    "id": "CStrip",
    "description": "CStrip is an Airwindows channel strip.",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "treb_frq",
        "default": 0.4
      },
      {
        "id": "bass_frq",
        "default": 0.4
      },
      {
        "id": "hipass",
        "default": 0
      },
      {
        "id": "gate",
        "default": 0
      },
      {
        "id": "compres",
        "default": 0
      },
      {
        "id": "comp_spd",
        "default": 0
      },
      {
        "id": "time_lag",
        "default": 0
      },
      {
        "id": "out_gain",
        "default": 0.5
      }
    ]
  },
  {
    "id": "CStrip2",
    "description": "refines and optimizes CStrip, by request!",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "treb_frq",
        "default": 0.5
      },
      {
        "id": "bass_frq",
        "default": 0.5
      },
      {
        "id": "low_cap",
        "default": 1
      },
      {
        "id": "hi_cap",
        "default": 0
      },
      {
        "id": "compres",
        "default": 0
      },
      {
        "id": "comp_spd",
        "default": 0
      },
      {
        "id": "output",
        "default": 0.33
      }
    ]
  },
  {
    "id": "Cabs",
    "description": "Cabs is an Airwindows guitar speaker cabinet simulator.",
    "parameters": [
      {
        "id": "cab_type",
        "default": 0
      },
      {
        "id": "intense",
        "default": 0.66
      },
      {
        "id": "rm_loud",
        "default": 0.33
      },
      {
        "id": "cab_size",
        "default": 0.66
      },
      {
        "id": "off_axis",
        "default": 0.33
      },
      {
        "id": "output",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Cabs2",
    "description": "uses really phasey filters to be a speaker cabinet simulator.",
    "parameters": [
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "hipass",
        "default": 0
      }
    ]
  },
  {
    "id": "Calibre",
    "description": "Calibre is a re-release of another old Character plugin.",
    "parameters": [
      {
        "id": "hardns",
        "default": 0.74
      },
      {
        "id": "persnlty",
        "default": 0.333333
      },
      {
        "id": "drive",
        "default": 0.333333
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "Cans",
    "description": "Cans is a room simulator for headphone mixers.",
    "parameters": [
      {
        "id": "room",
        "default": 0.5
      },
      {
        "id": "diffuse",
        "default": 0.5
      },
      {
        "id": "damping",
        "default": 0.5
      },
      {
        "id": "crossfd",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "CansAW",
    "description": "CansAW is Chris's Airwindows room, in a plugin, for headphone mixers.",
    "parameters": [
      {
        "id": "seat_pos",
        "default": 0.2
      }
    ]
  },
  {
    "id": "Capacitor",
    "description": "Capacitor is a lowpass/highpass filter of a new type.",
    "parameters": [
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "highpass",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Capacitor2",
    "description": "Capacitor2 is Capacitor with extra analog modeling and mojo.",
    "parameters": [
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "highpass",
        "default": 0
      },
      {
        "id": "non_lin",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Chamber",
    "description": "Chamber is a feedforward reverb based on the golden ratio.",
    "parameters": [
      {
        "id": "bigness",
        "default": 0.35
      },
      {
        "id": "longness",
        "default": 0.35
      },
      {
        "id": "liteness",
        "default": 0.35
      },
      {
        "id": "darkness",
        "default": 0.35
      },
      {
        "id": "wetness",
        "default": 0.35
      }
    ]
  },
  {
    "id": "Chamber2",
    "description": "Chamber2 is a feedforward reverb, a blur delay, and a glitch topping!",
    "parameters": [
      {
        "id": "delay",
        "default": 0.34
      },
      {
        "id": "regen",
        "default": 0.31
      },
      {
        "id": "thick",
        "default": 0.28
      },
      {
        "id": "wet",
        "default": 0.25
      }
    ]
  },
  {
    "id": "Channel4",
    "description": "Channel4 is a tone coloring plugin that gives more of an analog feel.",
    "parameters": [
      {
        "id": "console_type",
        "default": 0
      },
      {
        "id": "drive",
        "default": 0
      }
    ]
  },
  {
    "id": "Channel5",
    "description": "Channel5 is Channel for 2018, with new subtleties.",
    "parameters": [
      {
        "id": "console_type",
        "default": 0
      },
      {
        "id": "drive",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "Channel6",
    "description": "uses the Spiral algorithm.",
    "parameters": [
      {
        "id": "console_type",
        "default": 0
      },
      {
        "id": "drive",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "Channel7",
    "description": "improves slew clipping and lets you blend Channel 6 and 5.",
    "parameters": [
      {
        "id": "console_type",
        "default": 0
      },
      {
        "id": "drive",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "Channel8",
    "description": "Channel8 is Channel7 with updates from Capacitor2 and Slew3. More and better of what Channel is.",
    "parameters": [
      {
        "id": "console_type",
        "default": 0
      },
      {
        "id": "drive",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "Channel9",
    "description": "Channel9 is Channel8 with ultrasonic filtering, and new Teac and Mackie 'low end' settings.",
    "parameters": [
      {
        "id": "console_type",
        "default": 0
      },
      {
        "id": "drive",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "ChannelX",
    "description": "translates Channel9 into a profusion of wild experiments.",
    "parameters": [
      {
        "id": "console_type",
        "default": 0
      },
      {
        "id": "drive",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "ChimeyDeluxe",
    "description": "ChimeyDeluxe is a very flexible compressed DI conditioner.",
    "parameters": [
      {
        "id": "hell",
        "default": 0.5
      },
      {
        "id": "fizz",
        "default": 0.5
      },
      {
        "id": "pick",
        "default": 0.5
      },
      {
        "id": "satan",
        "default": 0.5
      },
      {
        "id": "danger",
        "default": 0.5
      },
      {
        "id": "crtical",
        "default": 0.5
      },
      {
        "id": "h_meat",
        "default": 0.5
      },
      {
        "id": "l_meat",
        "default": 0.5
      },
      {
        "id": "swing",
        "default": 0.5
      },
      {
        "id": "rarely",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ChimeyGuitar",
    "description": "ChimeyGuitar is a supremely compressible instrument amp.",
    "parameters": [
      {
        "id": "compres",
        "default": 0.5
      },
      {
        "id": "presnce",
        "default": 0.8
      },
      {
        "id": "high",
        "default": 0.7
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "low",
        "default": 0.7
      },
      {
        "id": "sub",
        "default": 0.4
      },
      {
        "id": "hspeakr",
        "default": 0.8
      },
      {
        "id": "lspeakr",
        "default": 0.4
      },
      {
        "id": "speed",
        "default": 0.3
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "ChimeyGuitar2",
    "description": "ChimeyGuitar2 is a wilder ChimeyGuitar.",
    "parameters": [
      {
        "id": "compres",
        "default": 0.6
      },
      {
        "id": "presnce",
        "default": 0.8
      },
      {
        "id": "high",
        "default": 0.7
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "low",
        "default": 0.7
      },
      {
        "id": "sub",
        "default": 0.4
      },
      {
        "id": "hspeakr",
        "default": 0.8
      },
      {
        "id": "lspeakr",
        "default": 0.4
      },
      {
        "id": "speed",
        "default": 0.8
      },
      {
        "id": "output",
        "default": 0.8
      }
    ]
  },
  {
    "id": "Chorus",
    "description": "Chorus is a mono chorus, also works as a vibrato.",
    "parameters": [
      {
        "id": "speed",
        "default": 0.5
      },
      {
        "id": "range",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ChorusEnsemble",
    "description": "ChorusEnsemble is a more complex, multi-tap mono chorus.",
    "parameters": [
      {
        "id": "speed",
        "default": 0.5
      },
      {
        "id": "range",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.8
      }
    ]
  },
  {
    "id": "ChromeOxide",
    "description": "ChromeOxide is an alternate path to vibey old tape sonics.",
    "parameters": [
      {
        "id": "intense",
        "default": 0.5
      },
      {
        "id": "bias",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Cider",
    "description": "Cider is a re-release of another old Character plugin.",
    "parameters": [
      {
        "id": "hardns",
        "default": 0.7
      },
      {
        "id": "persnlty",
        "default": 0.333333
      },
      {
        "id": "drive",
        "default": 0.333333
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "ClearCoat",
    "description": "ClearCoat is an array of bright ambience reverbs.",
    "parameters": [
      {
        "id": "select",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "ClipOnly",
    "description": "ClipOnly is a clipper plugin that suppresses the brightness of digital clipping without affecting unclipped samples.",
    "parameters": []
  },
  {
    "id": "ClipOnly2",
    "description": "suppresses the brightness of digital clipping without affecting unclipped samples, at any sample rate.",
    "parameters": []
  },
  {
    "id": "ClipOnly3",
    "description": "ClipOnly3 is just plain stinkin' loud.",
    "parameters": []
  },
  {
    "id": "ClipSoftly",
    "description": "ClipSoftly is ClipOnly2 but as a softclipper: a very handy building block.",
    "parameters": []
  },
  {
    "id": "CloudCoat",
    "description": "CloudCoat is an array of blur effects with a taste for evil.",
    "parameters": [
      {
        "id": "select",
        "default": 0.5
      },
      {
        "id": "sustain",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Coils",
    "description": "models the types of distortion you'll find in transformers.",
    "parameters": [
      {
        "id": "saturat",
        "default": 0
      },
      {
        "id": "core_dc",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Coils2",
    "description": "Coils2 is a transformer overdrive emulator.",
    "parameters": [
      {
        "id": "saturate",
        "default": 0
      },
      {
        "id": "cheapness",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Cojones",
    "description": "Cojones is a new kind of distorty.",
    "parameters": [
      {
        "id": "breathy",
        "default": 0.5
      },
      {
        "id": "cojones",
        "default": 0.5
      },
      {
        "id": "body",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Compresaturator",
    "description": "fades between compressing and soft clipping.",
    "parameters": [
      {
        "id": "drive",
        "default": 0.5
      },
      {
        "id": "clamp",
        "default": 0.5
      },
      {
        "id": "expand",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Console0Buss",
    "description": "Console0Buss is a radical, minimalist Console system.",
    "parameters": [
      {
        "id": "vol",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Console0Channel",
    "description": "Console0Channel is a radical, minimalist Console system.",
    "parameters": [
      {
        "id": "vol",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Console4Buss",
    "description": "Console4Buss is the original Airwindows ITB mixing system, a two-plugin mix buss replacement for DAWs.",
    "parameters": [
      {
        "id": "trim",
        "default": 1
      }
    ]
  },
  {
    "id": "Console4Channel",
    "description": "Console4Channel is the original Airwindows ITB mixing system, a two-plugin mix buss replacement for DAWs.",
    "parameters": [
      {
        "id": "trim",
        "default": 1
      }
    ]
  },
  {
    "id": "Console5Buss",
    "description": "Console5Buss is a richer, warmer Console system.",
    "parameters": [
      {
        "id": "input",
        "default": 1
      }
    ]
  },
  {
    "id": "Console5Channel",
    "description": "Console5Channel is a richer, warmer Console system.",
    "parameters": [
      {
        "id": "input",
        "default": 1
      }
    ]
  },
  {
    "id": "Console5DarkCh",
    "description": "Console5DarkCh is a richer, warmer Console system.",
    "parameters": [
      {
        "id": "input",
        "default": 1
      }
    ]
  },
  {
    "id": "Console6Buss",
    "description": "Console6Buss is a new more intense Console that peaks at lower dB.",
    "parameters": [
      {
        "id": "input",
        "default": 1
      }
    ]
  },
  {
    "id": "Console6Channel",
    "description": "Console6Channel is a new more intense Console that peaks at lower dB.",
    "parameters": [
      {
        "id": "input",
        "default": 1
      }
    ]
  },
  {
    "id": "Console7Buss",
    "description": "adds anti-alias filtering and special saturation curves.",
    "parameters": [
      {
        "id": "master",
        "default": 1
      }
    ]
  },
  {
    "id": "Console7Cascade",
    "description": "Console7Cascade is a drop-in replacement for Console7Channel that allows for MUCH higher gain.",
    "parameters": [
      {
        "id": "cascade",
        "default": 0.39
      }
    ]
  },
  {
    "id": "Console7Channel",
    "description": "adds anti-alias filtering and special saturation curves.",
    "parameters": [
      {
        "id": "fader",
        "default": 0.772
      }
    ]
  },
  {
    "id": "Console7Crunch",
    "description": "shows you Cascade but with its EQ weighted for more edge and grit.",
    "parameters": [
      {
        "id": "crunch",
        "default": 0.39
      }
    ]
  },
  {
    "id": "Console8BussHype",
    "description": "swaps out just the In section of Console8BussIn, for a brighter sparklier circuit.",
    "parameters": []
  },
  {
    "id": "Console8BussIn",
    "description": "moves to a channel/submix/buss topology and adds analog simulation.",
    "parameters": []
  },
  {
    "id": "Console8BussOut",
    "description": "moves to a channel/submix/buss topology and adds analog simulation.",
    "parameters": [
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Console8ChannelHype",
    "description": "swaps out just the In section of Console8ChannelIn, for a brighter sparklier circuit.",
    "parameters": []
  },
  {
    "id": "Console8ChannelIn",
    "description": "moves to a channel/submix/buss topology and adds analog simulation.",
    "parameters": []
  },
  {
    "id": "Console8ChannelOut",
    "description": "moves to a channel/submix/buss topology and adds analog simulation.",
    "parameters": [
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Console8LiteBuss",
    "description": "Console8LiteBuss is simplified Console8, working with just a single mix buss.",
    "parameters": [
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Console8LiteChannel",
    "description": "Console8LiteChannel is simplified Console8, working with just a single mix buss.",
    "parameters": [
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Console8SubHype",
    "description": "swaps out just the In section of Console8SubIn, for a brighter sparklier circuit.",
    "parameters": []
  },
  {
    "id": "Console8SubIn",
    "description": "moves to a channel/submix/buss topology and adds analog simulation.",
    "parameters": []
  },
  {
    "id": "Console8SubOut",
    "description": "moves to a channel/submix/buss topology and adds analog simulation.",
    "parameters": [
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Console9Buss",
    "description": "Console9Buss is just the summing from ConsoleX.",
    "parameters": [
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Console9Channel",
    "description": "Console9Channel is just the summing from ConsoleX.",
    "parameters": [
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleHBuss",
    "description": "Airwindows ConsoleHBuss.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "low",
        "default": 0.5
      },
      {
        "id": "thresh",
        "default": 1
      },
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "hipass",
        "default": 0
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleHChannel",
    "description": "Airwindows ConsoleHChannel.",
    "parameters": [
      {
        "id": "trim",
        "default": 0.25
      },
      {
        "id": "more",
        "default": 0
      },
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "low",
        "default": 0.5
      },
      {
        "id": "cross_fd",
        "default": 0
      },
      {
        "id": "tr_freq",
        "default": 0.5
      },
      {
        "id": "treble",
        "default": 0
      },
      {
        "id": "tr_crush",
        "default": 0.5
      },
      {
        "id": "hm_freq",
        "default": 0.5
      },
      {
        "id": "high_mid",
        "default": 0
      },
      {
        "id": "hmcrush",
        "default": 0.5
      },
      {
        "id": "lm_freq",
        "default": 0.5
      },
      {
        "id": "low_mid",
        "default": 0
      },
      {
        "id": "lmcrush",
        "default": 0.5
      },
      {
        "id": "bs_freq",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0
      },
      {
        "id": "bs_crush",
        "default": 0.5
      },
      {
        "id": "thresh",
        "default": 1
      },
      {
        "id": "attack",
        "default": 0.5
      },
      {
        "id": "release",
        "default": 0.5
      },
      {
        "id": "gate",
        "default": 0
      },
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "hipass",
        "default": 0
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleHPre",
    "description": "Airwindows ConsoleHPre.",
    "parameters": [
      {
        "id": "trim",
        "default": 0.25
      },
      {
        "id": "more",
        "default": 0
      },
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "low",
        "default": 0.5
      },
      {
        "id": "cross_fd",
        "default": 0
      },
      {
        "id": "tr_freq",
        "default": 0.5
      },
      {
        "id": "treble",
        "default": 0
      },
      {
        "id": "tr_crush",
        "default": 0.5
      },
      {
        "id": "hm_freq",
        "default": 0.5
      },
      {
        "id": "high_mid",
        "default": 0
      },
      {
        "id": "hmcrush",
        "default": 0.5
      },
      {
        "id": "lm_freq",
        "default": 0.5
      },
      {
        "id": "low_mid",
        "default": 0
      },
      {
        "id": "lmcrush",
        "default": 0.5
      },
      {
        "id": "bs_freq",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0
      },
      {
        "id": "bs_crush",
        "default": 0.5
      },
      {
        "id": "thresh",
        "default": 1
      },
      {
        "id": "attack",
        "default": 0.5
      },
      {
        "id": "release",
        "default": 0.5
      },
      {
        "id": "gate",
        "default": 0
      },
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "hipass",
        "default": 0
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleLABuss",
    "description": "ConsoleLABuss is the Airwindows take on the Quad Eight console.",
    "parameters": [
      {
        "id": "master",
        "default": 1
      }
    ]
  },
  {
    "id": "ConsoleLAChannel",
    "description": "ConsoleLAChannel is the Airwindows take on the Quad Eight console.",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleMCBuss",
    "description": "ConsoleMCBuss is the initial, bright take on the MCI console.",
    "parameters": [
      {
        "id": "master",
        "default": 1
      }
    ]
  },
  {
    "id": "ConsoleMCChannel",
    "description": "ConsoleMCChannel is the initial, bright take on the MCI console.",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "mid_freq",
        "default": 0.25
      },
      {
        "id": "mid_peak",
        "default": 0
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleMDBuss",
    "description": "goes for the tone shaping of the classic MCI console!",
    "parameters": [
      {
        "id": "master",
        "default": 1
      }
    ]
  },
  {
    "id": "ConsoleMDChannel",
    "description": "goes for the tone shaping of the classic MCI console!",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "mid_freq",
        "default": 0.25
      },
      {
        "id": "mid_peak",
        "default": 0
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleX2Buss",
    "description": "Airwindows ConsoleX2Buss.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "high_f",
        "default": 0.5
      },
      {
        "id": "hmid_f",
        "default": 0.5
      },
      {
        "id": "lmid_f",
        "default": 0.5
      },
      {
        "id": "bass_f",
        "default": 0.5
      },
      {
        "id": "thresh",
        "default": 1
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleX2Channel",
    "description": "Airwindows ConsoleX2Channel.",
    "parameters": [
      {
        "id": "trim",
        "default": 0.25
      },
      {
        "id": "more",
        "default": 0
      },
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "high_f",
        "default": 0.5
      },
      {
        "id": "hmid_f",
        "default": 0.5
      },
      {
        "id": "lmid_f",
        "default": 0.5
      },
      {
        "id": "bass_f",
        "default": 0.5
      },
      {
        "id": "thresh",
        "default": 1
      },
      {
        "id": "attack",
        "default": 0.5
      },
      {
        "id": "release",
        "default": 0.5
      },
      {
        "id": "gate",
        "default": 0
      },
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "hipass",
        "default": 0
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleX2Pre",
    "description": "Airwindows ConsoleX2Pre.",
    "parameters": [
      {
        "id": "trim",
        "default": 0.25
      },
      {
        "id": "more",
        "default": 0
      },
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "high_f",
        "default": 0.5
      },
      {
        "id": "hmid_f",
        "default": 0.5
      },
      {
        "id": "lmid_f",
        "default": 0.5
      },
      {
        "id": "bass_f",
        "default": 0.5
      },
      {
        "id": "thresh",
        "default": 1
      },
      {
        "id": "attack",
        "default": 0.5
      },
      {
        "id": "release",
        "default": 0.5
      },
      {
        "id": "gate",
        "default": 0
      },
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "hipass",
        "default": 0
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleX3",
    "description": "Airwindows ConsoleX3.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "high_f",
        "default": 0.5
      },
      {
        "id": "hmid_f",
        "default": 0.5
      },
      {
        "id": "lmid_f",
        "default": 0.5
      },
      {
        "id": "bass_f",
        "default": 0.5
      },
      {
        "id": "thresh",
        "default": 1
      },
      {
        "id": "attack",
        "default": 0.382
      },
      {
        "id": "release",
        "default": 0.618
      },
      {
        "id": "inv_wet",
        "default": 1
      },
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "cha_bus",
        "default": 0
      },
      {
        "id": "smooth",
        "default": 0.5
      },
      {
        "id": "more",
        "default": 0
      },
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "lowpas_q",
        "default": 0
      },
      {
        "id": "hipass",
        "default": 0
      },
      {
        "id": "hipass_q",
        "default": 0
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 1
      }
    ]
  },
  {
    "id": "ConsoleXBuss",
    "description": "Airwindows ConsoleXBuss.",
    "parameters": [
      {
        "id": "highpas",
        "default": 0
      },
      {
        "id": "lowpass",
        "default": 0
      },
      {
        "id": "air",
        "default": 0.5
      },
      {
        "id": "fire",
        "default": 0.5
      },
      {
        "id": "stone",
        "default": 0.5
      },
      {
        "id": "range",
        "default": 0.5
      },
      {
        "id": "fc_thrs",
        "default": 1
      },
      {
        "id": "sc_thrs",
        "default": 1
      },
      {
        "id": "fc_rati",
        "default": 1
      },
      {
        "id": "sc_rati",
        "default": 1
      },
      {
        "id": "fc_atk",
        "default": 0.5
      },
      {
        "id": "sc_atk",
        "default": 0.5
      },
      {
        "id": "fc_rls",
        "default": 0.5
      },
      {
        "id": "sc_rls",
        "default": 0.5
      },
      {
        "id": "fg_thrs",
        "default": 0
      },
      {
        "id": "sg_thrs",
        "default": 0
      },
      {
        "id": "fg_rati",
        "default": 1
      },
      {
        "id": "sg_rati",
        "default": 1
      },
      {
        "id": "fg_sust",
        "default": 0.5
      },
      {
        "id": "sg_sust",
        "default": 0.5
      },
      {
        "id": "fg_rls",
        "default": 0.5
      },
      {
        "id": "sg_rls",
        "default": 0.5
      },
      {
        "id": "tr_freq",
        "default": 0.5
      },
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "tr_reso",
        "default": 0.5
      },
      {
        "id": "hm_freq",
        "default": 0.5
      },
      {
        "id": "high_mid",
        "default": 0.5
      },
      {
        "id": "hm_reso",
        "default": 0.5
      },
      {
        "id": "lm_freq",
        "default": 0.5
      },
      {
        "id": "low_mid",
        "default": 0.5
      },
      {
        "id": "lm_reso",
        "default": 0.5
      },
      {
        "id": "bs_freq",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "bs_reso",
        "default": 0.5
      },
      {
        "id": "top_d_b",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleXChannel",
    "description": "Airwindows ConsoleXChannel.",
    "parameters": [
      {
        "id": "highpas",
        "default": 0
      },
      {
        "id": "lowpass",
        "default": 0
      },
      {
        "id": "air",
        "default": 0.5
      },
      {
        "id": "fire",
        "default": 0.5
      },
      {
        "id": "stone",
        "default": 0.5
      },
      {
        "id": "range",
        "default": 0.5
      },
      {
        "id": "fc_thrs",
        "default": 1
      },
      {
        "id": "sc_thrs",
        "default": 1
      },
      {
        "id": "fc_rati",
        "default": 1
      },
      {
        "id": "sc_rati",
        "default": 1
      },
      {
        "id": "fc_atk",
        "default": 0.5
      },
      {
        "id": "sc_atk",
        "default": 0.5
      },
      {
        "id": "fc_rls",
        "default": 0.5
      },
      {
        "id": "sc_rls",
        "default": 0.5
      },
      {
        "id": "fg_thrs",
        "default": 0
      },
      {
        "id": "sg_thrs",
        "default": 0
      },
      {
        "id": "fg_rati",
        "default": 1
      },
      {
        "id": "sg_rati",
        "default": 1
      },
      {
        "id": "fg_sust",
        "default": 0.5
      },
      {
        "id": "sg_sust",
        "default": 0.5
      },
      {
        "id": "fg_rls",
        "default": 0.5
      },
      {
        "id": "sg_rls",
        "default": 0.5
      },
      {
        "id": "tr_freq",
        "default": 0.5
      },
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "tr_reso",
        "default": 0.5
      },
      {
        "id": "hm_freq",
        "default": 0.5
      },
      {
        "id": "high_mid",
        "default": 0.5
      },
      {
        "id": "hm_reso",
        "default": 0.5
      },
      {
        "id": "lm_freq",
        "default": 0.5
      },
      {
        "id": "low_mid",
        "default": 0.5
      },
      {
        "id": "lm_reso",
        "default": 0.5
      },
      {
        "id": "bs_freq",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "bs_reso",
        "default": 0.5
      },
      {
        "id": "top_d_b",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ConsoleXPre",
    "description": "Airwindows ConsoleXPre.",
    "parameters": [
      {
        "id": "highpas",
        "default": 0
      },
      {
        "id": "lowpass",
        "default": 0
      },
      {
        "id": "air",
        "default": 0.5
      },
      {
        "id": "fire",
        "default": 0.5
      },
      {
        "id": "stone",
        "default": 0.5
      },
      {
        "id": "range",
        "default": 0.5
      },
      {
        "id": "fc_thrs",
        "default": 1
      },
      {
        "id": "sc_thrs",
        "default": 1
      },
      {
        "id": "fc_rati",
        "default": 1
      },
      {
        "id": "sc_rati",
        "default": 1
      },
      {
        "id": "fc_atk",
        "default": 0.5
      },
      {
        "id": "sc_atk",
        "default": 0.5
      },
      {
        "id": "fc_rls",
        "default": 0.5
      },
      {
        "id": "sc_rls",
        "default": 0.5
      },
      {
        "id": "fg_thrs",
        "default": 0
      },
      {
        "id": "sg_thrs",
        "default": 0
      },
      {
        "id": "fg_rati",
        "default": 1
      },
      {
        "id": "sg_rati",
        "default": 1
      },
      {
        "id": "fg_sust",
        "default": 0.5
      },
      {
        "id": "sg_sust",
        "default": 0.5
      },
      {
        "id": "fg_rls",
        "default": 0.5
      },
      {
        "id": "sg_rls",
        "default": 0.5
      },
      {
        "id": "tr_freq",
        "default": 0.5
      },
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "tr_reso",
        "default": 0.5
      },
      {
        "id": "hm_freq",
        "default": 0.5
      },
      {
        "id": "high_mid",
        "default": 0.5
      },
      {
        "id": "hm_reso",
        "default": 0.5
      },
      {
        "id": "lm_freq",
        "default": 0.5
      },
      {
        "id": "low_mid",
        "default": 0.5
      },
      {
        "id": "lm_reso",
        "default": 0.5
      },
      {
        "id": "bs_freq",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "bs_reso",
        "default": 0.5
      },
      {
        "id": "top_d_b",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ContentHideD",
    "description": "mutes audio except for brief glimpses.",
    "parameters": []
  },
  {
    "id": "CreamCoat",
    "description": "CreamCoat is a swiss army knife reverb with soft undersampling.",
    "parameters": [
      {
        "id": "select",
        "default": 0.5
      },
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "de_rez",
        "default": 1
      },
      {
        "id": "predlay",
        "default": 0
      },
      {
        "id": "wetness",
        "default": 0.25
      }
    ]
  },
  {
    "id": "Creature",
    "description": "Creature is a soft slew saturator, a new class of noisechanger.",
    "parameters": [
      {
        "id": "drive",
        "default": 0.26
      },
      {
        "id": "depth",
        "default": 0.26
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "CrickBass",
    "description": "CrickBass is a flexible but aggressive bass tone for dual pickups.",
    "parameters": [
      {
        "id": "drive",
        "default": 0.5
      },
      {
        "id": "tone",
        "default": 0.5
      }
    ]
  },
  {
    "id": "CrunchCoat",
    "description": "CrunchCoat is a cursed retro digital reverb!",
    "parameters": [
      {
        "id": "select",
        "default": 0.5
      },
      {
        "id": "regen",
        "default": 0
      },
      {
        "id": "de_rez",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "CrunchyGrooveWear",
    "description": "CrunchyGrooveWear is a version of GrooveWear for more edge and distortion.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.064
      },
      {
        "id": "apply",
        "default": 1
      }
    ]
  },
  {
    "id": "Crystal",
    "description": "Crystal is a tone shaper and buss soft-clipper.",
    "parameters": [
      {
        "id": "hardnss",
        "default": 0.7
      },
      {
        "id": "personl",
        "default": 1
      },
      {
        "id": "drive",
        "default": 0.333
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "DCVoltage",
    "description": "DCVoltage is literally a DC control voltage, in a plugin.",
    "parameters": [
      {
        "id": "voltage",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Dark",
    "description": "Dark is a wordlength reducer that gives your music a blacker backdrop.",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "DarkNoise",
    "description": "DarkNoise is an alternative method for producing bassier noise directly. Sound design stuff.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "dark",
        "default": 1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Dattorro",
    "description": "Dattorro is the resonant lowpass filter out of Donut.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reso",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "DeBess",
    "description": "DeBess is an improved DeEss, with perfect rejection of non-ess audio.",
    "parameters": [
      {
        "id": "intense",
        "default": 0
      },
      {
        "id": "sharp",
        "default": 0.5
      },
      {
        "id": "depth",
        "default": 0.5
      },
      {
        "id": "filter",
        "default": 0.5
      },
      {
        "id": "sense",
        "default": 0
      }
    ]
  },
  {
    "id": "DeBez",
    "description": "gives you retro sampley textures!",
    "parameters": [
      {
        "id": "de_bez",
        "default": 0.5
      },
      {
        "id": "de_rez",
        "default": 0.5
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DeCrackle",
    "description": "isolates clicks and vinyl crackles to remove them.",
    "parameters": [
      {
        "id": "filter",
        "default": 0.5
      },
      {
        "id": "window",
        "default": 0.5
      },
      {
        "id": "thresld",
        "default": 0.5
      },
      {
        "id": "surface",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DeEss",
    "description": "DeEss is the best de-essing solution there is. A go-to utility plugin.",
    "parameters": [
      {
        "id": "intense",
        "default": 0
      },
      {
        "id": "max_ds",
        "default": 0.5
      },
      {
        "id": "freq",
        "default": 0.5
      }
    ]
  },
  {
    "id": "DeHiss",
    "description": "tries to suppress background hiss, like a hiss gate.",
    "parameters": [
      {
        "id": "thresh",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DeNoise",
    "description": "can work as a multiband gate and as a wild effect.",
    "parameters": [
      {
        "id": "high",
        "default": 0
      },
      {
        "id": "hmid",
        "default": 0
      },
      {
        "id": "mid",
        "default": 0
      },
      {
        "id": "lmid",
        "default": 0
      },
      {
        "id": "bass",
        "default": 0
      },
      {
        "id": "sub",
        "default": 0
      },
      {
        "id": "speed",
        "default": 0.25
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DeRez",
    "description": "DeRez is an analog-style bit and sample rate crusher with continuous adjustments.",
    "parameters": [
      {
        "id": "rate",
        "default": 1
      },
      {
        "id": "rez",
        "default": 1
      }
    ]
  },
  {
    "id": "DeRez2",
    "description": "brings more authentic retro-digital hardware tones.",
    "parameters": [
      {
        "id": "rate",
        "default": 1
      },
      {
        "id": "rez",
        "default": 1
      },
      {
        "id": "hard",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DeRez3",
    "description": "reinvents retro digital tones.",
    "parameters": [
      {
        "id": "rate",
        "default": 1
      },
      {
        "id": "rez",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DeRez4",
    "description": "perfects retro digital tones.",
    "parameters": [
      {
        "id": "down_rez",
        "default": 0.618
      },
      {
        "id": "bright",
        "default": 0.618
      },
      {
        "id": "bassis",
        "default": 0.382
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "DeRez5",
    "description": "adds new forms of derezzing.",
    "parameters": [
      {
        "id": "derez",
        "default": 1
      },
      {
        "id": "trim",
        "default": 1
      },
      {
        "id": "square",
        "default": 0
      },
      {
        "id": "bright",
        "default": 1
      },
      {
        "id": "bassis",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "Deckwrecka",
    "description": "fattens and dirties up beats.",
    "parameters": [
      {
        "id": "wreck",
        "default": 0
      }
    ]
  },
  {
    "id": "Density",
    "description": "Density is a Swiss Army Knife of saturation/antisaturation.",
    "parameters": [
      {
        "id": "density",
        "default": 0.2
      },
      {
        "id": "highpass",
        "default": 0
      },
      {
        "id": "out_level",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Density2",
    "description": "Density2 is a different color for Density, some old code I had that people wanted.",
    "parameters": [
      {
        "id": "density",
        "default": 0.2
      },
      {
        "id": "highpass",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Density3",
    "description": "refines Density to keep up with recent developments.",
    "parameters": [
      {
        "id": "density",
        "default": 0
      },
      {
        "id": "highpas",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Desk",
    "description": "Desk is classic Airwindows subtle analog modeling.",
    "parameters": []
  },
  {
    "id": "Desk4",
    "description": "Desk4 is distinctive analog coloration (a tuneable version of the control-less Desk plugins).",
    "parameters": [
      {
        "id": "overdrive",
        "default": 0.27
      },
      {
        "id": "hi_choke",
        "default": 0.18
      },
      {
        "id": "power_sag",
        "default": 0.26
      },
      {
        "id": "frequency",
        "default": 0.54
      },
      {
        "id": "output_trim",
        "default": 0.84
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DigitalBlack",
    "description": "DigitalBlack is a quick, staccato gate.",
    "parameters": [
      {
        "id": "thresh",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Dirt",
    "description": "Dirt is a soft-clip distortion in the spirit of Edge.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.1
      },
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "highpass",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Discontapeity",
    "description": "combines air modeling with tape-style overdrive.",
    "parameters": [
      {
        "id": "more",
        "default": 0
      }
    ]
  },
  {
    "id": "Discontinuity",
    "description": "models air under intense loudness.",
    "parameters": [
      {
        "id": "top_d_b",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Disintegrate",
    "description": "Disintegrate is Discontinuity on steroids.",
    "parameters": [
      {
        "id": "top_d_b",
        "default": 0.5
      },
      {
        "id": "buf_size",
        "default": 0.5
      },
      {
        "id": "layers",
        "default": 0.2
      },
      {
        "id": "filter",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Distance",
    "description": "Distance is a sound design or reverb far-away-izer.",
    "parameters": [
      {
        "id": "distance",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Distance2",
    "description": "Distance2 is a versatile space shaper for creating depth.",
    "parameters": [
      {
        "id": "atmosph",
        "default": 0.85
      },
      {
        "id": "darken",
        "default": 0.618
      },
      {
        "id": "dry_wet",
        "default": 0.618
      }
    ]
  },
  {
    "id": "Distance3",
    "description": "combines the best parts of Distance and Discontinuity.",
    "parameters": [
      {
        "id": "distance",
        "default": 0.5
      },
      {
        "id": "top_d_b",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Distortion",
    "description": "Distortion is a slightly dark analog-style distortion with several presets, like Focus.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "mode",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DitherMeDiskers",
    "description": "DitherMeDiskers is dark deep 'dither' in a 16 bit version.",
    "parameters": []
  },
  {
    "id": "DitherMeTimbers",
    "description": "DitherMeTimbers is dark deep 'dither' in a 24 bit version.",
    "parameters": []
  },
  {
    "id": "Ditherbox",
    "description": "Ditherbox is a switchable selection of dithers in 16 and 24 bit, plus monitoring tools.",
    "parameters": [
      {
        "id": "type",
        "default": 0.86
      }
    ]
  },
  {
    "id": "Donut",
    "description": "Donut is in memory of Dilla.",
    "parameters": [
      {
        "id": "attack",
        "default": 0.5
      },
      {
        "id": "release",
        "default": 0.5
      },
      {
        "id": "base_frq",
        "default": 1
      },
      {
        "id": "move_frq",
        "default": 0.5
      },
      {
        "id": "base_res",
        "default": 0
      },
      {
        "id": "move_res",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "DoublePaul",
    "description": "DoublePaul is like PaulDither but more so.",
    "parameters": []
  },
  {
    "id": "Doublelay",
    "description": "Doublelay is StereoDoubler with independent delays and feedback.",
    "parameters": [
      {
        "id": "detune",
        "default": 0.2
      },
      {
        "id": "delay_l",
        "default": 0.1
      },
      {
        "id": "delay_r",
        "default": 0.2
      },
      {
        "id": "feedbk",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0.6
      }
    ]
  },
  {
    "id": "Drive",
    "description": "Drive is the angry distortion!",
    "parameters": [
      {
        "id": "drive",
        "default": 0
      },
      {
        "id": "highpass",
        "default": 0
      },
      {
        "id": "out_level",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DrumSlam",
    "description": "DrumSlam is a heavy-processing tape modeler.",
    "parameters": [
      {
        "id": "drive",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DubCenter",
    "description": "DubCenter is a version of DubSub where the bass reinforcement is purely mono.",
    "parameters": [
      {
        "id": "tgrind",
        "default": 0.9
      },
      {
        "id": "grd_out",
        "default": 0.5
      },
      {
        "id": "xover",
        "default": 0.74
      },
      {
        "id": "bs_drive",
        "default": 1
      },
      {
        "id": "bs_voice",
        "default": 0.95
      },
      {
        "id": "bass_out",
        "default": 0.5
      },
      {
        "id": "sb_drive",
        "default": 0.2
      },
      {
        "id": "sb_voice",
        "default": 0.2
      },
      {
        "id": "sub_out",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DubPlate",
    "description": "DubPlate is ruthless dubplate mastering for electronic music.",
    "parameters": []
  },
  {
    "id": "DubPlate2",
    "description": "DubPlate2 is like an ITB mastering house for electronic music.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      }
    ]
  },
  {
    "id": "DubSub",
    "description": "DubSub is a fully featured bass doctor.",
    "parameters": [
      {
        "id": "tgrind",
        "default": 0.9
      },
      {
        "id": "grd_out",
        "default": 0.5
      },
      {
        "id": "xover",
        "default": 0.74
      },
      {
        "id": "bs_drive",
        "default": 1
      },
      {
        "id": "bs_voice",
        "default": 0.95
      },
      {
        "id": "bass_out",
        "default": 0.5
      },
      {
        "id": "sb_drive",
        "default": 0.2
      },
      {
        "id": "sb_voice",
        "default": 0.2
      },
      {
        "id": "sub_out",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "DubSub2",
    "description": "DubSub2 is the essence of the Airwindows head bump.",
    "parameters": [
      {
        "id": "head_bmp",
        "default": 0.5
      },
      {
        "id": "head_frq",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Dubly",
    "description": "Dubly is a retro vibe and atmosphere maker.",
    "parameters": [
      {
        "id": "dubly",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Dubly2",
    "description": "Dubly2 is a key part of seventies sonics!",
    "parameters": [
      {
        "id": "enc_amnt",
        "default": 0.5
      },
      {
        "id": "enc_freq",
        "default": 0.5
      },
      {
        "id": "tape_drv",
        "default": 0
      },
      {
        "id": "dec_amnt",
        "default": 0.5
      },
      {
        "id": "dec_freq",
        "default": 0.5
      },
      {
        "id": "out_pad",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Dubly3",
    "description": "refines and transforms the Dubly sound.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "tilt",
        "default": 0.5
      },
      {
        "id": "shape",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.5
      }
    ]
  },
  {
    "id": "DustBunny",
    "description": "DustBunny is unpredictable distorty noise, like dust wedged under your turntable needle.",
    "parameters": [
      {
        "id": "bunny",
        "default": 0
      }
    ]
  },
  {
    "id": "Dynamics",
    "description": "Dynamics is a combination compressor gate.",
    "parameters": [
      {
        "id": "comp",
        "default": 0
      },
      {
        "id": "speed",
        "default": 0.5
      },
      {
        "id": "gate",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Dynamics2",
    "description": "Dynamics2 is the compressor gate for new Console plugins!",
    "parameters": [
      {
        "id": "thresh",
        "default": 1
      },
      {
        "id": "attack",
        "default": 0.5
      },
      {
        "id": "release",
        "default": 0.5
      },
      {
        "id": "gate",
        "default": 0
      }
    ]
  },
  {
    "id": "Dynamics3",
    "description": "morphs between vari-mu and expander!",
    "parameters": [
      {
        "id": "thresh",
        "default": 1
      },
      {
        "id": "attack",
        "default": 0.382
      },
      {
        "id": "release",
        "default": 0.618
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Dyno",
    "description": "Dyno is a lot like Mojo, but for intensity instead of loudness.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      }
    ]
  },
  {
    "id": "EQ",
    "description": "EQ is just the EQ parts of CStrip.",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "treb_frq",
        "default": 0.4
      },
      {
        "id": "bass_frq",
        "default": 0.4
      },
      {
        "id": "hipass",
        "default": 0
      },
      {
        "id": "out_gain",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Echojam",
    "description": "Echojam is an echo effect that is secretly a reverb.",
    "parameters": [
      {
        "id": "select",
        "default": 0.5
      },
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "speed",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "EdIsDim",
    "description": "EdIsDim is mid/side conversion utility plugins.",
    "parameters": [
      {
        "id": "edi_s_di_m",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Edge",
    "description": "Edge is a seven-stage distortion with Hypersonic filtering and tone shaping controls.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.1
      },
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "highpass",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Elation",
    "description": "Elation is a re-release of another old Character plugin.",
    "parameters": [
      {
        "id": "dry_wet",
        "default": 1
      },
      {
        "id": "persnlty",
        "default": 0.333333
      },
      {
        "id": "drive",
        "default": 0.333333
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "ElectroHat",
    "description": "ElectroHat is a hi-hat tone generator that uses the original sound as a control voltage.",
    "parameters": [
      {
        "id": "hi_hat",
        "default": 0
      },
      {
        "id": "trim",
        "default": 0.5
      },
      {
        "id": "bright",
        "default": 1
      },
      {
        "id": "output",
        "default": 0.1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Elliptical",
    "description": "highpasses the side channel.",
    "parameters": [
      {
        "id": "cutoff",
        "default": 0.5
      },
      {
        "id": "slope",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Energy",
    "description": "Energy is electrifying fixed-frequency treble boosts.",
    "parameters": [
      {
        "id": "hiss",
        "default": 0.5
      },
      {
        "id": "glitter",
        "default": 0.5
      },
      {
        "id": "rat",
        "default": 0.5
      },
      {
        "id": "fizz",
        "default": 0.5
      },
      {
        "id": "scrape",
        "default": 0.5
      },
      {
        "id": "chug",
        "default": 0.5
      },
      {
        "id": "yowr",
        "default": 0.5
      },
      {
        "id": "snarl",
        "default": 0.5
      },
      {
        "id": "i_dr_wt",
        "default": 1
      }
    ]
  },
  {
    "id": "Energy2",
    "description": "Energy2 is electrifying fixed-frequency treble boosts for high sample rate.",
    "parameters": [
      {
        "id": "hiss",
        "default": 0.5
      },
      {
        "id": "glitter",
        "default": 0.5
      },
      {
        "id": "rat",
        "default": 0.5
      },
      {
        "id": "fizz",
        "default": 0.5
      },
      {
        "id": "scrape",
        "default": 0.5
      },
      {
        "id": "chug",
        "default": 0.5
      },
      {
        "id": "yowr",
        "default": 0.5
      },
      {
        "id": "snarl",
        "default": 0.5
      },
      {
        "id": "i_dr_wt",
        "default": 1
      }
    ]
  },
  {
    "id": "Ensemble",
    "description": "Ensemble is a weird flangey little modulation effect.",
    "parameters": [
      {
        "id": "ensemble",
        "default": 0.5
      },
      {
        "id": "fullness",
        "default": 0
      },
      {
        "id": "brighten",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "EveryConsole",
    "description": "EveryConsole is mix-and-match Airwindows Console.",
    "parameters": [
      {
        "id": "con_type",
        "default": 0
      },
      {
        "id": "in_trim",
        "default": 0.5
      },
      {
        "id": "out_trim",
        "default": 0.5
      }
    ]
  },
  {
    "id": "EverySlew",
    "description": "EverySlew is a wide variety of unique sound processing tools.",
    "parameters": [
      {
        "id": "slew",
        "default": 0
      },
      {
        "id": "depth",
        "default": 1
      },
      {
        "id": "halo",
        "default": 0.16
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "EveryTrim",
    "description": "EveryTrim is Left/Right, Mid/Side, and Master in one plugin.",
    "parameters": [
      {
        "id": "left",
        "default": 0.5
      },
      {
        "id": "right",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "side",
        "default": 0.5
      },
      {
        "id": "master",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Exciter",
    "description": "Exciter is an Aural Exciter plugin that can be both subtle and extreme.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.6
      },
      {
        "id": "excite",
        "default": 0
      }
    ]
  },
  {
    "id": "Facet",
    "description": "Facet is a new kind of hard clip that adds two sharp corners into the wave.",
    "parameters": [
      {
        "id": "facet",
        "default": 1
      }
    ]
  },
  {
    "id": "FastDistance",
    "description": "FastDistance is a sort of ultra-efficient lowpass filter.",
    "parameters": [
      {
        "id": "distnce",
        "default": 0
      }
    ]
  },
  {
    "id": "FatEQ",
    "description": "balances bands only with density.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "out",
        "default": 1
      }
    ]
  },
  {
    "id": "FathomFive",
    "description": "FathomFive is a way of supplementing extreme bass that’s not just EQ.",
    "parameters": [
      {
        "id": "root_note",
        "default": 1
      },
      {
        "id": "sub_octave",
        "default": 0
      },
      {
        "id": "frequency",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "FinalClip",
    "description": "FinalClip is one stage of ADClip8 set up to clip +6dB for Final Cut Pro.",
    "parameters": []
  },
  {
    "id": "FireAmp",
    "description": "FireAmp is a bright, loud, tubey amp sim for leads and dirt guitar.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "tone",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.8
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Flipity",
    "description": "Flipity is a channel phase flipper/swapper utility.",
    "parameters": [
      {
        "id": "flipity",
        "default": 0
      }
    ]
  },
  {
    "id": "Floor",
    "description": "Floor is fake bottom octave for fun and profit!",
    "parameters": [
      {
        "id": "floor",
        "default": 0
      },
      {
        "id": "drive",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Flutter",
    "description": "Flutter is the flutter from ToTape6, standalone.",
    "parameters": [
      {
        "id": "flutter",
        "default": 0
      }
    ]
  },
  {
    "id": "Flutter2",
    "description": "Flutter2 is the flutter from ToTape7, standalone.",
    "parameters": [
      {
        "id": "flutter",
        "default": 0.5
      },
      {
        "id": "speed",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Focus",
    "description": "brings out clarity by distorting. Aggressive, subtle, flexible.",
    "parameters": [
      {
        "id": "boost",
        "default": 0
      },
      {
        "id": "focus",
        "default": 0.5
      },
      {
        "id": "mode",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Fracture",
    "description": "Fracture is a frequency multiplier/waveshaper with a soft disruption to the sound.",
    "parameters": [
      {
        "id": "drive",
        "default": 0.25
      },
      {
        "id": "fracture",
        "default": 0.5
      },
      {
        "id": "out_lvl",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Fracture2",
    "description": "Fracture2 is a wavefolder that allows more extreme disruption.",
    "parameters": [
      {
        "id": "drive",
        "default": 0.1
      },
      {
        "id": "fractre",
        "default": 0
      },
      {
        "id": "thresh",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "FromTape",
    "description": "FromTape is a minimalist, cleaner analog tape emulation.",
    "parameters": [
      {
        "id": "louder",
        "default": 0.5
      },
      {
        "id": "softer",
        "default": 0.5
      },
      {
        "id": "weight",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Galactic",
    "description": "Galactic is a super-reverb designed specially for pads and space ambient.",
    "parameters": [
      {
        "id": "replace",
        "default": 0.5
      },
      {
        "id": "brightness",
        "default": 0.5
      },
      {
        "id": "detune",
        "default": 0.5
      },
      {
        "id": "bigness",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Galactic2",
    "description": "Galactic2 is a super-reverb REdesigned specially for pads and space ambient.",
    "parameters": [
      {
        "id": "drive",
        "default": 0.5
      },
      {
        "id": "sustain",
        "default": 0.5
      },
      {
        "id": "darken",
        "default": 0.5
      },
      {
        "id": "wetness",
        "default": 1
      }
    ]
  },
  {
    "id": "Galactic3",
    "description": "Galactic3 is exactly Galactic again, but with better undersampling.",
    "parameters": [
      {
        "id": "replace",
        "default": 0.5
      },
      {
        "id": "brightns",
        "default": 0.5
      },
      {
        "id": "detune",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 1
      },
      {
        "id": "bigness",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "GalacticVibe",
    "description": "GalacticVibe is the stereo vibrato from the original Galactic reverb.",
    "parameters": [
      {
        "id": "drift",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Gatelope",
    "description": "Gatelope is a special gate that applies filters.",
    "parameters": [
      {
        "id": "thresh",
        "default": 0
      },
      {
        "id": "treb_sus",
        "default": 1
      },
      {
        "id": "bass_sus",
        "default": 0.5
      },
      {
        "id": "attack_s",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "GlitchShifter",
    "description": "GlitchShifter is a really gnarly, raw-sounding pitch shifter with a dose of insanity!",
    "parameters": [
      {
        "id": "note",
        "default": 0.5
      },
      {
        "id": "trim",
        "default": 0.5
      },
      {
        "id": "tighten",
        "default": 0.5
      },
      {
        "id": "feedbck",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "GoldenSlew",
    "description": "GoldenSlew is a multistage slew clipper based on the Golden Ratio.",
    "parameters": [
      {
        "id": "slew",
        "default": 0
      }
    ]
  },
  {
    "id": "Golem",
    "description": "lets you blend a stereo track of two mics on an amp.",
    "parameters": [
      {
        "id": "balance",
        "default": 0.5
      },
      {
        "id": "offset",
        "default": 0.5
      },
      {
        "id": "phase",
        "default": 0
      }
    ]
  },
  {
    "id": "GrindAmp",
    "description": "GrindAmp is a heavier amp sim for many purposes.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "tone",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.8
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Gringer",
    "description": "Gringer is a full-wave rectifier plugin, like a Green Ringer guitar effect.",
    "parameters": []
  },
  {
    "id": "GrooveWear",
    "description": "GrooveWear is for scrubbing highs off mechanically like a stylus would.",
    "parameters": [
      {
        "id": "wear",
        "default": 0.064
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "GuitarConditioner",
    "description": "GuitarConditioner is like a Tube Screamer voicing without the squishiness and indistinctness.",
    "parameters": []
  },
  {
    "id": "HardVacuum",
    "description": "HardVacuum is tube style saturation effects.",
    "parameters": [
      {
        "id": "drive",
        "default": 0
      },
      {
        "id": "warmth",
        "default": 0
      },
      {
        "id": "aura",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "HermeTrim",
    "description": "HermeTrim is Very Fine Adjustments, otherwise just like EveryTrim.",
    "parameters": [
      {
        "id": "left",
        "default": 0.5
      },
      {
        "id": "right",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "side",
        "default": 0.5
      },
      {
        "id": "master",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Hermepass",
    "description": "Hermepass is a mastering highpass to set by ear only.",
    "parameters": [
      {
        "id": "cutoff",
        "default": 0.5
      },
      {
        "id": "slope",
        "default": 0.5
      }
    ]
  },
  {
    "id": "HighGlossDither",
    "description": "HighGlossDither is a hybrid between shiny dither and truncation! Unnatural science experiment.",
    "parameters": []
  },
  {
    "id": "HighImpact",
    "description": "HighImpact is distorted grit and punch without fatness.",
    "parameters": [
      {
        "id": "impact",
        "default": 0
      },
      {
        "id": "output_level",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0
      }
    ]
  },
  {
    "id": "Highpass",
    "description": "Highpass is a time warp, for retro midrangey sounds.",
    "parameters": [
      {
        "id": "highpass",
        "default": 0
      },
      {
        "id": "loose_tight",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Highpass2",
    "description": "Highpass2 is an unusual-sounding variable-slope highpass filter.",
    "parameters": [
      {
        "id": "hipass",
        "default": 0
      },
      {
        "id": "ls_tite",
        "default": 0.5
      },
      {
        "id": "poles",
        "default": 0.25
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "HipCrush",
    "description": "HipCrush is the de-rez section for ConsoleH.",
    "parameters": [
      {
        "id": "hi_freq",
        "default": 0.5
      },
      {
        "id": "high",
        "default": 0
      },
      {
        "id": "hi_crush",
        "default": 0.5
      },
      {
        "id": "mid_freq",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0
      },
      {
        "id": "md_crush",
        "default": 0.5
      },
      {
        "id": "lo_freq",
        "default": 0.5
      },
      {
        "id": "low",
        "default": 0
      },
      {
        "id": "lo_crush",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Holt",
    "description": "Holt is a synth-like resonant lowpass filter focussed on bass frequencies.",
    "parameters": [
      {
        "id": "freq",
        "default": 1
      },
      {
        "id": "reso",
        "default": 0.5
      },
      {
        "id": "poles",
        "default": 1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Holt2",
    "description": "Holt2 is a bass-cab-like resonant lowpass filter.",
    "parameters": [
      {
        "id": "freq",
        "default": 1
      },
      {
        "id": "reso",
        "default": 0.5
      },
      {
        "id": "poles",
        "default": 1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Hombre",
    "description": "Hombre is atmosphere and texture (through very short delays).",
    "parameters": [
      {
        "id": "voicing",
        "default": 0.421
      },
      {
        "id": "intensity",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Huge",
    "description": "Huge is a dirty, dirty loudenator.",
    "parameters": [
      {
        "id": "huge",
        "default": 0.2
      },
      {
        "id": "nasty",
        "default": 0.2
      }
    ]
  },
  {
    "id": "Hull",
    "description": "Hull is an alternate form of highpass/lowpass filter.",
    "parameters": [
      {
        "id": "freq",
        "default": 0
      },
      {
        "id": "bright",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Hull2",
    "description": "Hull2 is a very clear three-band EQ.",
    "parameters": [
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Hype",
    "description": "Hype is a treble softening experiment gone strangely awry :).",
    "parameters": []
  },
  {
    "id": "Hypersoft",
    "description": "Hypersoft is a more extreme form of soft-clipper.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "depth",
        "default": 0.5
      },
      {
        "id": "bright",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.5
      }
    ]
  },
  {
    "id": "HypersonX",
    "description": "HypersonX is like UltrasonX but with seven stages instead of five.",
    "parameters": [
      {
        "id": "q",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Hypersonic",
    "description": "Hypersonic is Ultrasonic, but steeper and higher cutoff.",
    "parameters": []
  },
  {
    "id": "Infinity",
    "description": "Infinity is a MatrixVerb specifically designed to sustain and layer sounds forever.",
    "parameters": [
      {
        "id": "filter",
        "default": 1
      },
      {
        "id": "damping",
        "default": 0
      },
      {
        "id": "size",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Infinity2",
    "description": "expands Infinity with more tone shaping and a much-requested kill-switch!",
    "parameters": [
      {
        "id": "filter",
        "default": 1
      },
      {
        "id": "size",
        "default": 0.5
      },
      {
        "id": "damping",
        "default": 0
      },
      {
        "id": "allpass",
        "default": 1
      },
      {
        "id": "feedback",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Inflamer",
    "description": "Inflamer is an Airwindowsized take on the waveshapers in Oxford Inflator.",
    "parameters": [
      {
        "id": "drive",
        "default": 0.5
      },
      {
        "id": "curve",
        "default": 0.5
      },
      {
        "id": "effect",
        "default": 1
      }
    ]
  },
  {
    "id": "Infrasonic",
    "description": "Infrasonic is a very steep subsonic filter, built like Ultrasonic.",
    "parameters": []
  },
  {
    "id": "Interstage",
    "description": "Interstage is a subtle and sophisticated analogifier.",
    "parameters": []
  },
  {
    "id": "IronOxide5",
    "description": "IronOxide5 is the old school, heavily colored Airwindows tape emulation.",
    "parameters": [
      {
        "id": "input_trim",
        "default": 0.5
      },
      {
        "id": "tape_high",
        "default": 0.562341
      },
      {
        "id": "tape_low",
        "default": 0.562341
      },
      {
        "id": "flutter",
        "default": 0.5
      },
      {
        "id": "noise",
        "default": 0.5
      },
      {
        "id": "output_trim",
        "default": 0.5
      },
      {
        "id": "inv_dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "IronOxideClassic",
    "description": "IronOxideClassic is the purer, simpler, early form of Iron Oxide before all the features.",
    "parameters": [
      {
        "id": "input_trim",
        "default": 0.5
      },
      {
        "id": "tape_speed",
        "default": 0.562341
      },
      {
        "id": "output_trim",
        "default": 0.5
      }
    ]
  },
  {
    "id": "IronOxideClassic2",
    "description": "IronOxideClassic2 is my bandpassy tape sim, updated for high sample rate and aliasing control.",
    "parameters": [
      {
        "id": "input_trim",
        "default": 0.5
      },
      {
        "id": "tape_speed",
        "default": 0.562341
      },
      {
        "id": "output_trim",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Isolator",
    "description": "Isolator is a steep highpass or lowpass filter, like you might find in a speaker crossover.",
    "parameters": [
      {
        "id": "freq",
        "default": 1
      },
      {
        "id": "high",
        "default": 0
      },
      {
        "id": "low",
        "default": 1
      }
    ]
  },
  {
    "id": "Isolator2",
    "description": "Isolator2 is Isolator, but with control smoothing and a new resonance booster.",
    "parameters": [
      {
        "id": "freq",
        "default": 1
      },
      {
        "id": "reso",
        "default": 0
      },
      {
        "id": "high",
        "default": 0
      },
      {
        "id": "low",
        "default": 1
      }
    ]
  },
  {
    "id": "Isolator3",
    "description": "Isolator3 is Isolator2, but on one slider, with a band-narrower control.",
    "parameters": [
      {
        "id": "iso",
        "default": 0.5
      },
      {
        "id": "q",
        "default": 0
      }
    ]
  },
  {
    "id": "Kalman",
    "description": "Kalman is not a real filter!",
    "parameters": [
      {
        "id": "kalman",
        "default": 0.5
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "LRConvolve",
    "description": "multiplies each channel by the other!",
    "parameters": []
  },
  {
    "id": "LRConvolve2",
    "description": "multiplies each channel by the other, plus Soar!",
    "parameters": [
      {
        "id": "soar",
        "default": 0
      }
    ]
  },
  {
    "id": "LRConvolve3",
    "description": "gates one channel by the other, roughly or cleanly.",
    "parameters": [
      {
        "id": "smooth",
        "default": 0
      },
      {
        "id": "channel",
        "default": 0
      }
    ]
  },
  {
    "id": "LRFlipTimer",
    "description": "LRFlipTimer is a utility that swaps Left with Right every few (1-10) minutes.",
    "parameters": [
      {
        "id": "minutes",
        "default": 0
      }
    ]
  },
  {
    "id": "LeadAmp",
    "description": "LeadAmp is an amp sim with a clear, penetrating, vocal tone.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "tone",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.8
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "LeftoMono",
    "description": "copies one channel to both, losslessly.",
    "parameters": []
  },
  {
    "id": "LilAmp",
    "description": "LilAmp is a tiny amp sim, like a little bitty practice amp without that much gain.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "tone",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.8
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Logical4",
    "description": "Logical4 is a classic 2-buss compressor.",
    "parameters": [
      {
        "id": "threshold",
        "default": 0.5
      },
      {
        "id": "ratio",
        "default": 0.2
      },
      {
        "id": "speed",
        "default": 0.19202
      },
      {
        "id": "makeup_gn",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Longhand",
    "description": "Longhand is an experiment in softclipping.",
    "parameters": [
      {
        "id": "input",
        "default": 0.445
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Loud",
    "description": "Loud is distortion and demolition of air molecules, modeled.",
    "parameters": [
      {
        "id": "boost",
        "default": 0
      },
      {
        "id": "output_level",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Lowpass",
    "description": "deepens the tone, leaves a gloss and textural modifications.",
    "parameters": [
      {
        "id": "lowpass",
        "default": 1
      },
      {
        "id": "soft_hard",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Lowpass2",
    "description": "Lowpass2 is an unusual-sounding variable-slope lowpass filter.",
    "parameters": [
      {
        "id": "lowpass",
        "default": 0
      },
      {
        "id": "sft_hrd",
        "default": 0.5
      },
      {
        "id": "poles",
        "default": 0.25
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Luxor",
    "description": "Luxor is a re-release of another old Character plugin.",
    "parameters": [
      {
        "id": "hardns",
        "default": 0.7
      },
      {
        "id": "persnlty",
        "default": 0.333333
      },
      {
        "id": "drive",
        "default": 0.333333
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "MSFlipTimer",
    "description": "MSFlipTimer is a utility that swaps stereo with mono every few (1-10) minutes.",
    "parameters": [
      {
        "id": "minutes",
        "default": 0
      }
    ]
  },
  {
    "id": "MV",
    "description": "MV is a dual-mono reverb based on BitShiftGain and the old Midiverbs.",
    "parameters": [
      {
        "id": "depth",
        "default": 0.5
      },
      {
        "id": "bright",
        "default": 0.5
      },
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "MV2",
    "description": "MV2 is a dual-mono reverb based on BitShiftGain and the old Midiverbs, adapted to high sample rates.",
    "parameters": [
      {
        "id": "depth",
        "default": 0.5
      },
      {
        "id": "bright",
        "default": 0.5
      },
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "MackEQ",
    "description": "MackEQ is the Mackie distortion but with treble and bass controls added.",
    "parameters": [
      {
        "id": "trim",
        "default": 0.1
      },
      {
        "id": "hi",
        "default": 0.5
      },
      {
        "id": "lo",
        "default": 0.5
      },
      {
        "id": "gain",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Mackity",
    "description": "Mackity is an emulation of the input stage of a vintage Mackie 1202!",
    "parameters": [
      {
        "id": "in_trim",
        "default": 0.1
      },
      {
        "id": "out_pad",
        "default": 1
      }
    ]
  },
  {
    "id": "Mastering",
    "description": "Mastering is Airwindows style, and can do things nothing else can!",
    "parameters": [
      {
        "id": "glue",
        "default": 0
      },
      {
        "id": "scope",
        "default": 0.5
      },
      {
        "id": "skronk",
        "default": 0.5
      },
      {
        "id": "girth",
        "default": 0.5
      },
      {
        "id": "drive",
        "default": 0.5
      },
      {
        "id": "dither",
        "default": 1
      }
    ]
  },
  {
    "id": "Mastering2",
    "description": "Mastering2 is Airwindows style, and can do elliptical EQ now!",
    "parameters": [
      {
        "id": "sidepas",
        "default": 0
      },
      {
        "id": "glue",
        "default": 0
      },
      {
        "id": "scope",
        "default": 0.5
      },
      {
        "id": "skronk",
        "default": 0.5
      },
      {
        "id": "girth",
        "default": 0.5
      },
      {
        "id": "drive",
        "default": 0.5
      },
      {
        "id": "dither",
        "default": 1
      }
    ]
  },
  {
    "id": "MatrixVerb",
    "description": "MatrixVerb is a wildly adjustable, strangely colorful reverb for deep and flexible spaces.",
    "parameters": [
      {
        "id": "filter",
        "default": 1
      },
      {
        "id": "damping",
        "default": 0
      },
      {
        "id": "speed",
        "default": 0
      },
      {
        "id": "vibrato",
        "default": 0
      },
      {
        "id": "rm_size",
        "default": 0.5
      },
      {
        "id": "flavor",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Melt",
    "description": "Melt is a wobbly chorusy weird diffuse effect.",
    "parameters": [
      {
        "id": "depth",
        "default": 0.25
      },
      {
        "id": "range",
        "default": 0.75
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "MidAmp",
    "description": "MidAmp is a clean amp sim meant to work like a loud Twin or something of that nature.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "tone",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.8
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "MidSide",
    "description": "MidSide is the other side of the EdIsDim mid/side conversion utility plugin.",
    "parameters": [
      {
        "id": "mid_side",
        "default": 0.5
      }
    ]
  },
  {
    "id": "MoNoam",
    "description": "gives you variations on mono, mid, and side in different channels.",
    "parameters": [
      {
        "id": "monotor",
        "default": 0
      }
    ]
  },
  {
    "id": "Mojo",
    "description": "Mojo is a biggenator that also works as a loudenator.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Monitoring",
    "description": "Monitoring is your one-stop shop for final 2-buss work!",
    "parameters": [
      {
        "id": "monitor",
        "default": 0
      }
    ]
  },
  {
    "id": "Monitoring2",
    "description": "Monitoring2 is Monitoring, but with Dark as the wordlength reducer.",
    "parameters": [
      {
        "id": "monitor",
        "default": 0
      }
    ]
  },
  {
    "id": "Monitoring3",
    "description": "Monitoring3 is Monitoring, but with Ten Nines into Dark as the wordlength reducer.",
    "parameters": [
      {
        "id": "monitor",
        "default": 0
      }
    ]
  },
  {
    "id": "MultiBandDistortion",
    "description": "MultiBandDistortion is an old weird gnarly sound wrecker :).",
    "parameters": [
      {
        "id": "freqcy",
        "default": 0.5
      },
      {
        "id": "h_gain",
        "default": 0
      },
      {
        "id": "l_gain",
        "default": 0
      },
      {
        "id": "h_hard",
        "default": 0
      },
      {
        "id": "l_hard",
        "default": 0
      },
      {
        "id": "h_mtrx",
        "default": 1
      },
      {
        "id": "l_mtrx",
        "default": 1
      },
      {
        "id": "stable",
        "default": 1
      },
      {
        "id": "output",
        "default": 0.75
      }
    ]
  },
  {
    "id": "NCSeventeen",
    "description": "NCSeventeen is Dirty Loud!",
    "parameters": [
      {
        "id": "louder",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "NaturalizeDither",
    "description": "NaturalizeDither is deterministic dither that uses Benford Realness calculations for each sample.",
    "parameters": []
  },
  {
    "id": "Neverland",
    "description": "Neverland is a re-release of my old Neve-style color adder, exacly as it was.",
    "parameters": [
      {
        "id": "hardns",
        "default": 0.74
      },
      {
        "id": "persnlty",
        "default": 0.333333
      },
      {
        "id": "drive",
        "default": 0.333333
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "Nikola",
    "description": "Nikola is an Audio Tesla Coil plugin! Note: audio tesla coils don't sound nice.",
    "parameters": [
      {
        "id": "voltage",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "NodeDither",
    "description": "NodeDither is adjusta-TPDF-dither, like a dither flanger. Can do Paul and Tape settings.",
    "parameters": [
      {
        "id": "node",
        "default": 0.04
      },
      {
        "id": "phase",
        "default": 0
      }
    ]
  },
  {
    "id": "Noise",
    "description": "Noise is the Airwindows deep noise oscillator, as a sound reinforcer.",
    "parameters": [
      {
        "id": "high_cut",
        "default": 0.5
      },
      {
        "id": "low_cut",
        "default": 0.5
      },
      {
        "id": "lshape",
        "default": 0.5
      },
      {
        "id": "decay",
        "default": 1
      },
      {
        "id": "distnc",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "NonlinearSpace",
    "description": "NonlinearSpace is a flexible reverb plugin.",
    "parameters": [
      {
        "id": "smp_rate",
        "default": 0.3
      },
      {
        "id": "livenes",
        "default": 0.5
      },
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "nonlin",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "NotJustAnotherCD",
    "description": "NotJustAnotherCD is a next-gen wordlength reducers for 16 bit with DeRez.",
    "parameters": []
  },
  {
    "id": "NotJustAnotherDither",
    "description": "NotJustAnotherDither is a next-gen wordlength reducers for 24 bit with DeRez.",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "OneCornerClip",
    "description": "OneCornerClip is an ultimate full-bandwidth clipper.",
    "parameters": [
      {
        "id": "input",
        "default": 0.333333
      },
      {
        "id": "pos_thr",
        "default": 0.966
      },
      {
        "id": "neg_thr",
        "default": 0.966
      },
      {
        "id": "voicing",
        "default": 0.618
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "OrbitKick",
    "description": "OrbitKick is a bass generator and kick drum reinforcer.",
    "parameters": [
      {
        "id": "drop",
        "default": 0.5
      },
      {
        "id": "shape",
        "default": 0.5
      },
      {
        "id": "start",
        "default": 0.5
      },
      {
        "id": "finish",
        "default": 0.5
      },
      {
        "id": "thresh",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Overheads",
    "description": "Overheads is for compressing only part of the sound, strangely!",
    "parameters": [
      {
        "id": "compr",
        "default": 0
      },
      {
        "id": "sharp",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "PDBuss",
    "description": "PDBuss is Console5 and PurestDrive, sittin’ in a tree… (i.e. both at once, on channels and buss).",
    "parameters": [
      {
        "id": "gain",
        "default": 1
      },
      {
        "id": "drive",
        "default": 1
      }
    ]
  },
  {
    "id": "PDChannel",
    "description": "PDChannel is Console5 and PurestDrive, sittin’ in a tree… (i.e. both at once, on channels and buss).",
    "parameters": [
      {
        "id": "gain",
        "default": 1
      },
      {
        "id": "drive",
        "default": 1
      }
    ]
  },
  {
    "id": "Pafnuty",
    "description": "Pafnuty is a Chebyshev filter, that adds harmonics.",
    "parameters": [
      {
        "id": "second",
        "default": 0.5
      },
      {
        "id": "third",
        "default": 0.5
      },
      {
        "id": "fourth",
        "default": 0.5
      },
      {
        "id": "fifth",
        "default": 0.5
      },
      {
        "id": "sixth",
        "default": 0.5
      },
      {
        "id": "seventh",
        "default": 0.5
      },
      {
        "id": "eighth",
        "default": 0.5
      },
      {
        "id": "ninth",
        "default": 0.5
      },
      {
        "id": "tenth",
        "default": 0.5
      },
      {
        "id": "elevnth",
        "default": 0.5
      },
      {
        "id": "twelvth",
        "default": 0.5
      },
      {
        "id": "thirtnh",
        "default": 0.5
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Pafnuty2",
    "description": "Pafnuty2 is a Chebyshev filter, that adds harmonics, and fits in the VCV Rack port.",
    "parameters": [
      {
        "id": "second",
        "default": 0.5
      },
      {
        "id": "third",
        "default": 0.5
      },
      {
        "id": "fourth",
        "default": 0.5
      },
      {
        "id": "fifth",
        "default": 0.5
      },
      {
        "id": "sixth",
        "default": 0.5
      },
      {
        "id": "seventh",
        "default": 0.5
      },
      {
        "id": "eighth",
        "default": 0.5
      },
      {
        "id": "ninth",
        "default": 0.5
      },
      {
        "id": "tenth",
        "default": 0.5
      },
      {
        "id": "inv_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Parametric",
    "description": "Parametric is three bands of ConsoleX EQ in advance.",
    "parameters": [
      {
        "id": "tr_freq",
        "default": 0.5
      },
      {
        "id": "treble",
        "default": 0.5
      },
      {
        "id": "tr_reso",
        "default": 0.5
      },
      {
        "id": "hm_freq",
        "default": 0.5
      },
      {
        "id": "high_mid",
        "default": 0.5
      },
      {
        "id": "hm_reso",
        "default": 0.5
      },
      {
        "id": "lm_freq",
        "default": 0.5
      },
      {
        "id": "low_mid",
        "default": 0.5
      },
      {
        "id": "lm_reso",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "PaulDither",
    "description": "PaulDither is a highpassed TPDF dither. (quieter, airier).",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "PaulWide",
    "description": "PaulWide is a highpassed TPDF wide dither. (quieter, airier AND wider).",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "PeaksOnly",
    "description": "PeaksOnly is a transformative mix check tool.",
    "parameters": []
  },
  {
    "id": "Pear",
    "description": "Pear is the testbed for a new filter, implemented as a highpass/lowpass shelf.",
    "parameters": [
      {
        "id": "bit_freq",
        "default": 1
      },
      {
        "id": "poles",
        "default": 0.5
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Pear2",
    "description": "Pear2 is my Pear filter plus nonlinearity.",
    "parameters": [
      {
        "id": "freq",
        "default": 1
      },
      {
        "id": "non_lin",
        "default": 0.5
      },
      {
        "id": "poles",
        "default": 0.5
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "PearEQ",
    "description": "PearEQ is a six-band Pear-based graphic EQ.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "sub",
        "default": 0.5
      }
    ]
  },
  {
    "id": "PearLiteEQ",
    "description": "PearLiteEQ is a four-band Pear-based graphic EQ.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      }
    ]
  },
  {
    "id": "PhaseNudge",
    "description": "PhaseNudge is a phase rotator/allpass filter.",
    "parameters": [
      {
        "id": "phase_nudge",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "PitchDelay",
    "description": "PitchDelay is TapeDelay2 but with pitch shift instead of flutter.",
    "parameters": [
      {
        "id": "time",
        "default": 1
      },
      {
        "id": "regen",
        "default": 0
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reso",
        "default": 0
      },
      {
        "id": "pitch",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "PitchNasty",
    "description": "PitchNasty is a primitive pitch shifter that also has primitive time-stretch artifacts.",
    "parameters": [
      {
        "id": "note",
        "default": 0
      },
      {
        "id": "bend",
        "default": 0
      },
      {
        "id": "grind",
        "default": 0.25
      },
      {
        "id": "feedbck",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "PlatinumSlew",
    "description": "PlatinumSlew is the best easy-to-use slew clipper.",
    "parameters": [
      {
        "id": "slew",
        "default": 0
      }
    ]
  },
  {
    "id": "PocketVerbs",
    "description": "PocketVerbs is my popular old special effects reverbs plugin!",
    "parameters": [
      {
        "id": "type",
        "default": 0
      },
      {
        "id": "size",
        "default": 0.5
      },
      {
        "id": "gating",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Pockey",
    "description": "Pockey is 12 bit (and under) lo-fi hiphop in a plugin.",
    "parameters": [
      {
        "id": "de_freq",
        "default": 0
      },
      {
        "id": "de_rez",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Pockey2",
    "description": "Pockey2 is more efficient, more intense lo-fi hiphop in a plugin.",
    "parameters": [
      {
        "id": "de_freq",
        "default": 0
      },
      {
        "id": "de_rez",
        "default": 0.66
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Podcast",
    "description": "Podcast is a simpler pile of curve-style compressors with hard clipping.",
    "parameters": [
      {
        "id": "boost",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "PodcastDeluxe",
    "description": "PodcastDeluxe is a pile of compressors (curve style) and phase rotators.",
    "parameters": [
      {
        "id": "boost",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Point",
    "description": "Point is an explosive transient designer.",
    "parameters": [
      {
        "id": "input_trim",
        "default": 0.5
      },
      {
        "id": "point",
        "default": 0.5
      },
      {
        "id": "reaction_speed",
        "default": 0.5
      }
    ]
  },
  {
    "id": "PointyDeluxe",
    "description": "devours all mix space.",
    "parameters": [
      {
        "id": "hell",
        "default": 0.5
      },
      {
        "id": "fizz",
        "default": 0.5
      },
      {
        "id": "pick",
        "default": 0.5
      },
      {
        "id": "satan",
        "default": 0.5
      },
      {
        "id": "danger",
        "default": 0.5
      },
      {
        "id": "crtical",
        "default": 0.5
      },
      {
        "id": "h_meat",
        "default": 0.5
      },
      {
        "id": "l_meat",
        "default": 0.5
      },
      {
        "id": "swing",
        "default": 0.5
      },
      {
        "id": "rarely",
        "default": 0.5
      }
    ]
  },
  {
    "id": "PointyGuitar",
    "description": "PointyGuitar is a supremely adaptable instrument amp.",
    "parameters": [
      {
        "id": "drive",
        "default": 0.6
      },
      {
        "id": "presnce",
        "default": 0.5
      },
      {
        "id": "high",
        "default": 0.8
      },
      {
        "id": "mid",
        "default": 0.6
      },
      {
        "id": "low",
        "default": 0.4
      },
      {
        "id": "sub",
        "default": 0.5
      },
      {
        "id": "hspeakr",
        "default": 0.7
      },
      {
        "id": "lspeakr",
        "default": 0.4
      },
      {
        "id": "gate",
        "default": 0
      },
      {
        "id": "output",
        "default": 0.7
      }
    ]
  },
  {
    "id": "Pop",
    "description": "Pop is a crazy overcompressor with a very exaggerated sound.",
    "parameters": [
      {
        "id": "intenst",
        "default": 0.3
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Pop2",
    "description": "adds control and punch to Pop.",
    "parameters": [
      {
        "id": "compres",
        "default": 0.5
      },
      {
        "id": "attack",
        "default": 0.5
      },
      {
        "id": "release",
        "default": 0.5
      },
      {
        "id": "drive",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Pop3",
    "description": "Pop3 is the dynamics from ConsoleX.",
    "parameters": [
      {
        "id": "thresld",
        "default": 1
      },
      {
        "id": "c_ratio",
        "default": 0.5
      },
      {
        "id": "c_atk",
        "default": 0.5
      },
      {
        "id": "c_rls",
        "default": 0.5
      },
      {
        "id": "thresld_2",
        "default": 0
      },
      {
        "id": "g_ratio",
        "default": 0.5
      },
      {
        "id": "g_sust",
        "default": 0.5
      },
      {
        "id": "g_rls",
        "default": 0.5
      }
    ]
  },
  {
    "id": "PowerSag",
    "description": "PowerSag is for emulating power supply limitations in analog modeling.",
    "parameters": [
      {
        "id": "depth",
        "default": 0
      },
      {
        "id": "speed",
        "default": 0.3
      }
    ]
  },
  {
    "id": "PowerSag2",
    "description": "PowerSag2 is my improved circuit-starve plugin, now with inverse effect!",
    "parameters": [
      {
        "id": "range",
        "default": 0.3
      },
      {
        "id": "inv_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Precious",
    "description": "Precious is a re-release of another old Character plugin.",
    "parameters": [
      {
        "id": "hardns",
        "default": 0.7
      },
      {
        "id": "persnlty",
        "default": 0.333333
      },
      {
        "id": "drive",
        "default": 0.333333
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "Preponderant",
    "description": "Preponderant is Airwindows Anti-Soothe, a strange tone intensifier and balancer.",
    "parameters": [
      {
        "id": "narrow",
        "default": 0.25
      },
      {
        "id": "medium",
        "default": 0.5
      },
      {
        "id": "wide",
        "default": 0.75
      },
      {
        "id": "resonan",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Pressure4",
    "description": "Pressure4 is a compressor adjustable between vari-mu and ‘new york’ peak-retaining behaviors.",
    "parameters": [
      {
        "id": "pressure",
        "default": 0
      },
      {
        "id": "speed",
        "default": 0.2
      },
      {
        "id": "mewiness",
        "default": 1
      },
      {
        "id": "output_gain",
        "default": 1
      }
    ]
  },
  {
    "id": "Pressure5",
    "description": "expands Pressure4 with after-boost and built-in ClipOnly2.",
    "parameters": [
      {
        "id": "pressre",
        "default": 0
      },
      {
        "id": "speed",
        "default": 0.25
      },
      {
        "id": "mewines",
        "default": 1
      },
      {
        "id": "paw_claw",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Pressure6",
    "description": "refines the Pressure compressor and how it moves.",
    "parameters": [
      {
        "id": "compres",
        "default": 0
      },
      {
        "id": "ratio",
        "default": 1
      }
    ]
  },
  {
    "id": "PrimeFIR",
    "description": "PrimeFIR is a mostly linear-phase brickwall with a taste for the bizarre!",
    "parameters": [
      {
        "id": "freq",
        "default": 1
      },
      {
        "id": "window",
        "default": 0.5
      },
      {
        "id": "prime",
        "default": 0
      }
    ]
  },
  {
    "id": "PunchyDeluxe",
    "description": "Airwindows PunchyDeluxe.",
    "parameters": [
      {
        "id": "hell",
        "default": 0.5
      },
      {
        "id": "fizz",
        "default": 0.5
      },
      {
        "id": "pick",
        "default": 0.5
      },
      {
        "id": "satan",
        "default": 0.5
      },
      {
        "id": "danger",
        "default": 0.5
      },
      {
        "id": "crtical",
        "default": 0.5
      },
      {
        "id": "h_meat",
        "default": 0.5
      },
      {
        "id": "l_meat",
        "default": 0.5
      },
      {
        "id": "swing",
        "default": 0.5
      },
      {
        "id": "rarely",
        "default": 0.5
      }
    ]
  },
  {
    "id": "PunchyGuitar",
    "description": "Airwindows PunchyGuitar.",
    "parameters": [
      {
        "id": "drive",
        "default": 0.7
      },
      {
        "id": "presnce",
        "default": 0.1
      },
      {
        "id": "high",
        "default": 0.8
      },
      {
        "id": "mid",
        "default": 0.6
      },
      {
        "id": "low",
        "default": 0.4
      },
      {
        "id": "sub",
        "default": 0.1
      },
      {
        "id": "hspeakr",
        "default": 0.8
      },
      {
        "id": "lspeakr",
        "default": 0.5
      },
      {
        "id": "gate",
        "default": 0
      },
      {
        "id": "output",
        "default": 0.3
      }
    ]
  },
  {
    "id": "PurestAir",
    "description": "PurestAir is a brightness experiment.",
    "parameters": [
      {
        "id": "boost",
        "default": 0.5
      },
      {
        "id": "limit",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "PurestConsole2Buss",
    "description": "PurestConsole2Buss is the distributed filter version of PurestConsole.",
    "parameters": []
  },
  {
    "id": "PurestConsole2Channel",
    "description": "PurestConsole2Channel is the distributed filter version of PurestConsole.",
    "parameters": []
  },
  {
    "id": "PurestConsole3Buss",
    "description": "PurestConsole3Buss is an alternate algorithm for minimalist Console.",
    "parameters": []
  },
  {
    "id": "PurestConsole3Channel",
    "description": "PurestConsole3Channel is an alternate algorithm for minimalist Console.",
    "parameters": []
  },
  {
    "id": "PurestConsole4Buss",
    "description": "Airwindows PurestConsole4Buss.",
    "parameters": [
      {
        "id": "smooth",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 1
      }
    ]
  },
  {
    "id": "PurestConsole4Channel",
    "description": "Airwindows PurestConsole4Channel.",
    "parameters": [
      {
        "id": "smooth",
        "default": 0.5
      },
      {
        "id": "pan",
        "default": 0.5
      },
      {
        "id": "fader",
        "default": 1
      }
    ]
  },
  {
    "id": "PurestConsoleBuss",
    "description": "PurestConsoleBuss is the most free from coloration Console system.",
    "parameters": []
  },
  {
    "id": "PurestConsoleChannel",
    "description": "PurestConsoleChannel is the most free from coloration Console system.",
    "parameters": []
  },
  {
    "id": "PurestDrive",
    "description": "PurestDrive is the magic saturation plugin of subtlety and French House tone.",
    "parameters": [
      {
        "id": "drive",
        "default": 0
      }
    ]
  },
  {
    "id": "PurestDualPan",
    "description": "PurestDualPan is an updated PurestGain but as a dual pan.",
    "parameters": [
      {
        "id": "l_vol",
        "default": 0.5
      },
      {
        "id": "l_pan",
        "default": 0
      },
      {
        "id": "r_vol",
        "default": 0.5
      },
      {
        "id": "r_pan",
        "default": 1
      }
    ]
  },
  {
    "id": "PurestEcho",
    "description": "PurestEcho is optimized Airwindows echo with exactly four evenly spaced taps on tap.",
    "parameters": [
      {
        "id": "time",
        "default": 1
      },
      {
        "id": "tap_1",
        "default": 1
      },
      {
        "id": "tap_2",
        "default": 0
      },
      {
        "id": "tap_3",
        "default": 0
      },
      {
        "id": "tap_4",
        "default": 0
      }
    ]
  },
  {
    "id": "PurestFade",
    "description": "PurestFade is just like PurestGain, but for LONG fades.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "fade",
        "default": 1
      }
    ]
  },
  {
    "id": "PurestGain",
    "description": "PurestGain is a high-res noise shaped gain, with smoothed fader.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "slow_fade",
        "default": 1
      }
    ]
  },
  {
    "id": "PurestSaturation",
    "description": "PurestSaturation is an experiment in softclipping.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "PurestSquish",
    "description": "PurestSquish is an open-sounding compressor with bass bloom.",
    "parameters": [
      {
        "id": "squish",
        "default": 0
      },
      {
        "id": "bass_blm",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "PurestWarm",
    "description": "PurestWarm is a subtle tone shaper and warmth adder.",
    "parameters": [
      {
        "id": "polarity",
        "default": 0
      }
    ]
  },
  {
    "id": "PurestWarm2",
    "description": "adds dual dry/wet controls for each side of the waveform.",
    "parameters": [
      {
        "id": "dry_pos",
        "default": 0
      },
      {
        "id": "dry_neg",
        "default": 0
      }
    ]
  },
  {
    "id": "PurestWarm3",
    "description": "PurestWarm3 is a subtle tone shaper and warmth adder.",
    "parameters": [
      {
        "id": "asym",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Pyewacket",
    "description": "Pyewacket is an old school compressor for high definition transients. Adds no fatness, just energy.",
    "parameters": [
      {
        "id": "input_gain",
        "default": 0.5
      },
      {
        "id": "release",
        "default": 0.5
      },
      {
        "id": "output_gain",
        "default": 0.5
      }
    ]
  },
  {
    "id": "RawGlitters",
    "description": "RawGlitters is just the quantization from Dither Me Timbers… and the opposite, as a brightener.",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "RawTimbers",
    "description": "RawTimbers is just the quantization from Dither Me Timbers… and the opposite, as a brightener.",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "Recurve",
    "description": "Recurve is a special buss compressor with no threshold point.",
    "parameters": []
  },
  {
    "id": "Remap",
    "description": "puts the guts back into overloudenated audio!",
    "parameters": [
      {
        "id": "remap",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "ResEQ",
    "description": "ResEQ is a bank of mostly midrange resonances.",
    "parameters": [
      {
        "id": "reso_1",
        "default": 0
      },
      {
        "id": "reso_2",
        "default": 0
      },
      {
        "id": "reso_3",
        "default": 0
      },
      {
        "id": "reso_4",
        "default": 0
      },
      {
        "id": "reso_5",
        "default": 0
      },
      {
        "id": "reso_6",
        "default": 0
      },
      {
        "id": "reso_7",
        "default": 0
      },
      {
        "id": "reso_8",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0
      }
    ]
  },
  {
    "id": "ResEQ2",
    "description": "ResEQ2 is a single, sharp, sonorous mid peak.",
    "parameters": [
      {
        "id": "msweep",
        "default": 0.5
      },
      {
        "id": "mboost",
        "default": 0
      }
    ]
  },
  {
    "id": "RetroBass",
    "description": "RetroBass is a special kind of highpass.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Reverb",
    "description": "Reverb is simplified and tuned MatrixVerb, adjusting everything for each optimum verb size.",
    "parameters": [
      {
        "id": "big",
        "default": 0.5
      },
      {
        "id": "wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Righteous4",
    "description": "Righteous4 is a final output stage for targeting dynamic range.",
    "parameters": [
      {
        "id": "ltarget",
        "default": 0
      },
      {
        "id": "bt_depth",
        "default": 0
      }
    ]
  },
  {
    "id": "RightoMono",
    "description": "copies one channel to both, losslessly.",
    "parameters": []
  },
  {
    "id": "RingModulator",
    "description": "repitches sounds mathematically, not harmonically.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "freq_2",
        "default": 0.5
      },
      {
        "id": "soar",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0
      }
    ]
  },
  {
    "id": "SampleDelay",
    "description": "SampleDelay is three delays combined: millisecond, sample and subsample.",
    "parameters": [
      {
        "id": "ms",
        "default": 0
      },
      {
        "id": "samples",
        "default": 0
      },
      {
        "id": "subsamp",
        "default": 0
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Shape",
    "description": "Shape is an asymmetrical waveshaper for peak manipulating.",
    "parameters": [
      {
        "id": "shape",
        "default": 0.5
      },
      {
        "id": "neg_pos",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ShortBuss",
    "description": "chases second harmonic, to add or remove it.",
    "parameters": [
      {
        "id": "short_bs",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "SideDull",
    "description": "SideDull is like Sidepass, but a lowpass on the side channel. Treble-centerer.",
    "parameters": [
      {
        "id": "cutoff",
        "default": 0
      }
    ]
  },
  {
    "id": "Sidepass",
    "description": "Sidepass is a simple utility plugin, a highpass on the side channel. Mono-maker.",
    "parameters": [
      {
        "id": "cutoff",
        "default": 0
      }
    ]
  },
  {
    "id": "Silhouette",
    "description": "replaces the sound with raw noise sculpted to match its dynamics.",
    "parameters": [
      {
        "id": "dry_wet",
        "default": 0
      }
    ]
  },
  {
    "id": "Silken",
    "description": "Silken is a high frequency boost that gives ambience and texture.",
    "parameters": [
      {
        "id": "silken",
        "default": 0
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "window",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Sinew",
    "description": "combines sines and slew clipping for a tape bias effect!",
    "parameters": [
      {
        "id": "sinew",
        "default": 0.5
      }
    ]
  },
  {
    "id": "SingleEndedTriode",
    "description": "SingleEndedTriode is unusual analog modeling effects.",
    "parameters": [
      {
        "id": "triode",
        "default": 0
      },
      {
        "id": "clas_ab",
        "default": 0
      },
      {
        "id": "clas_b",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0
      }
    ]
  },
  {
    "id": "Slew",
    "description": "Slew is a slew clipper, which darkens treble in an unusual way.",
    "parameters": [
      {
        "id": "clamping",
        "default": 0
      }
    ]
  },
  {
    "id": "Slew2",
    "description": "works like a de-esser or acceleration limiter: controls extreme highs.",
    "parameters": [
      {
        "id": "clamping",
        "default": 0
      }
    ]
  },
  {
    "id": "Slew3",
    "description": "Slew3 is a new approach to slew clipping meant for a more analog-like darkening effect.",
    "parameters": [
      {
        "id": "clampng",
        "default": 0
      }
    ]
  },
  {
    "id": "Slew4",
    "description": "Slew4 is tape compression without the tape, for brightness control.",
    "parameters": [
      {
        "id": "compres",
        "default": 0.5
      }
    ]
  },
  {
    "id": "SlewOnly",
    "description": "SlewOnly is a mix check plugin that shows you only the extreme highs.",
    "parameters": []
  },
  {
    "id": "SlewSonic",
    "description": "combines SlewOnly with ultrasonic filtering to solo brightness.",
    "parameters": [
      {
        "id": "mute",
        "default": 0.5
      },
      {
        "id": "bright",
        "default": 0
      }
    ]
  },
  {
    "id": "Smooth",
    "description": "can tame pointy sounds or make drums explode.",
    "parameters": [
      {
        "id": "smooth",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "SmoothEQ",
    "description": "SmoothEQ is a sharp, accurate, transparent three-band filter.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "low",
        "default": 0.5
      },
      {
        "id": "xover_h",
        "default": 0.6
      },
      {
        "id": "xover_l",
        "default": 0.4
      }
    ]
  },
  {
    "id": "SmoothEQ2",
    "description": "SmoothEQ2 is a wildly intuitive vibe EQ with clarity and intensity.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "high_f",
        "default": 0.5
      },
      {
        "id": "hmid_f",
        "default": 0.5
      },
      {
        "id": "lmid_f",
        "default": 0.5
      },
      {
        "id": "bass_f",
        "default": 0.5
      }
    ]
  },
  {
    "id": "SmoothEQ3",
    "description": "SmoothEQ3 is the most approachable EQ.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "mid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      }
    ]
  },
  {
    "id": "SoftClock",
    "description": "SoftClock is a groove-oriented time reference.",
    "parameters": [
      {
        "id": "tempo",
        "default": 0.2
      },
      {
        "id": "count",
        "default": 0.2
      },
      {
        "id": "tuple",
        "default": 0.2
      },
      {
        "id": "swing",
        "default": 0
      },
      {
        "id": "big_beat",
        "default": 0
      },
      {
        "id": "accents",
        "default": 0.5
      },
      {
        "id": "boost",
        "default": 0.5
      },
      {
        "id": "speed",
        "default": 0.5
      }
    ]
  },
  {
    "id": "SoftClock2",
    "description": "SoftClock2 is a groove-oriented time reference.",
    "parameters": [
      {
        "id": "tempo",
        "default": 0.2
      },
      {
        "id": "count",
        "default": 0.2
      },
      {
        "id": "tuple",
        "default": 0.2
      },
      {
        "id": "swing",
        "default": 0
      },
      {
        "id": "peak",
        "default": 0
      },
      {
        "id": "valley",
        "default": 0
      },
      {
        "id": "accents",
        "default": 0.5
      },
      {
        "id": "boost",
        "default": 0.5
      },
      {
        "id": "speed",
        "default": 0.5
      }
    ]
  },
  {
    "id": "SoftClock3",
    "description": "SoftClock3 is a groove-oriented time reference.",
    "parameters": [
      {
        "id": "tempo",
        "default": 0.2
      },
      {
        "id": "count",
        "default": 0.2
      },
      {
        "id": "tuple",
        "default": 0.2
      },
      {
        "id": "triplet",
        "default": 0
      },
      {
        "id": "flavor",
        "default": 0.5
      }
    ]
  },
  {
    "id": "SoftGate",
    "description": "SoftGate is a gate that can mute hiss and smooth sample tails.",
    "parameters": [
      {
        "id": "thresh",
        "default": 0.5
      },
      {
        "id": "darken",
        "default": 0.5
      },
      {
        "id": "silence",
        "default": 0
      }
    ]
  },
  {
    "id": "SpatializeDither",
    "description": "SpatializeDither is a high-performance clarity and accuracy dither.",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "Spiral",
    "description": "Spiral is the new best smoothest distortion algorithm.",
    "parameters": []
  },
  {
    "id": "Spiral2",
    "description": "Spiral2 is Spiral with controls including Presence.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "highpass",
        "default": 0
      },
      {
        "id": "presence",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Spiral3",
    "description": "Airwindows Spiral3.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "smooth",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "SquareRoot",
    "description": "SquareRoot has new discoveries in soft saturation!",
    "parameters": [
      {
        "id": "in_",
        "default": 0.5
      },
      {
        "id": "soar",
        "default": 0
      },
      {
        "id": "out",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Srsly",
    "description": "Srsly is a psychoacoustic stereo processor.",
    "parameters": [
      {
        "id": "center",
        "default": 0
      },
      {
        "id": "space",
        "default": 0
      },
      {
        "id": "level",
        "default": 1
      },
      {
        "id": "q",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Srsly2",
    "description": "Srsly2 is a revisit of Srsly, to make the stereo widening more extreme.",
    "parameters": [
      {
        "id": "center",
        "default": 0.5
      },
      {
        "id": "space",
        "default": 0.5
      },
      {
        "id": "level",
        "default": 1
      },
      {
        "id": "q",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Srsly3",
    "description": "Srsly3 is Srsly2, with a Nonlin control to analogify the filters.",
    "parameters": [
      {
        "id": "center",
        "default": 0.5
      },
      {
        "id": "space",
        "default": 0.5
      },
      {
        "id": "level",
        "default": 1
      },
      {
        "id": "q",
        "default": 0.5
      },
      {
        "id": "nonlin",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "StarChild",
    "description": "StarChild is a weird digital ambience/echo plugin.",
    "parameters": [
      {
        "id": "sustain",
        "default": 1
      },
      {
        "id": "grain",
        "default": 0.7
      },
      {
        "id": "dry_wet",
        "default": 0.2
      }
    ]
  },
  {
    "id": "StarChild2",
    "description": "StarChild2 is a weird digital ambience/echo plugin adapted to high sample rates.",
    "parameters": [
      {
        "id": "sustain",
        "default": 1
      },
      {
        "id": "grain",
        "default": 0.7
      },
      {
        "id": "dry_wet",
        "default": 0.2
      }
    ]
  },
  {
    "id": "StereoChorus",
    "description": "StereoChorus is a nice basic stereo chorus.",
    "parameters": [
      {
        "id": "speed",
        "default": 0
      },
      {
        "id": "depth",
        "default": 0
      }
    ]
  },
  {
    "id": "StereoDoubler",
    "description": "StereoDoubler is like GlitchShifter optimized for pitch shift doubling and tripling.",
    "parameters": [
      {
        "id": "detune",
        "default": 0.6
      },
      {
        "id": "dry_wet",
        "default": 0.6
      }
    ]
  },
  {
    "id": "StereoEnsemble",
    "description": "StereoEnsemble is a sort of hyperchorus blast from the past.",
    "parameters": [
      {
        "id": "depth",
        "default": 0.5
      },
      {
        "id": "fxlevel",
        "default": 1
      }
    ]
  },
  {
    "id": "StereoFX",
    "description": "StereoFX is an aggressive stereo widener.",
    "parameters": [
      {
        "id": "wide",
        "default": 0
      },
      {
        "id": "mono_bs",
        "default": 0
      },
      {
        "id": "csquish",
        "default": 0
      }
    ]
  },
  {
    "id": "StoneFireComp",
    "description": "StoneFireComp is some of the dynamics for ConsoleX.",
    "parameters": [
      {
        "id": "fire_th",
        "default": 1
      },
      {
        "id": "attack",
        "default": 0.5
      },
      {
        "id": "release",
        "default": 0.5
      },
      {
        "id": "fire",
        "default": 0.5
      },
      {
        "id": "stone_th",
        "default": 1
      },
      {
        "id": "attack_2",
        "default": 0.5
      },
      {
        "id": "release_2",
        "default": 0.5
      },
      {
        "id": "stone",
        "default": 0.5
      },
      {
        "id": "range",
        "default": 0.5
      },
      {
        "id": "ratio",
        "default": 1
      }
    ]
  },
  {
    "id": "Stonefire",
    "description": "Stonefire is the non-EQ EQ designed for ConsoleX.",
    "parameters": [
      {
        "id": "air",
        "default": 0.5
      },
      {
        "id": "fire",
        "default": 0.5
      },
      {
        "id": "stone",
        "default": 0.5
      },
      {
        "id": "range",
        "default": 0.5
      }
    ]
  },
  {
    "id": "StudioTan",
    "description": "StudioTan is all the 'non-dither' dithers, up to date and convenient.",
    "parameters": [
      {
        "id": "quantzr",
        "default": 0
      }
    ]
  },
  {
    "id": "SubTight",
    "description": "uses a variation on the Creature algorithm to tighten sub-lows.",
    "parameters": [
      {
        "id": "trim",
        "default": 0.3
      },
      {
        "id": "steep",
        "default": 0.5
      }
    ]
  },
  {
    "id": "SubsOnly",
    "description": "SubsOnly is a mix check plugin that shows you only the extreme lows.",
    "parameters": []
  },
  {
    "id": "Surge",
    "description": "Surge is a compressor for accentuating beats and pulses.",
    "parameters": [
      {
        "id": "surge",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "SurgeTide",
    "description": "SurgeTide is a surge and flow dynamics plugin.",
    "parameters": [
      {
        "id": "surge_node",
        "default": 0.5
      },
      {
        "id": "surge_rate",
        "default": 0.3
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Suzan",
    "description": "Suzan is a new type of ladder filter.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reso",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "SweetWide",
    "description": "SweetWide is a strange grungy stereo widener.",
    "parameters": [
      {
        "id": "soar",
        "default": 0
      },
      {
        "id": "un_wide",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Sweeten",
    "description": "Sweeten is where you can find super-clean second harmonic.",
    "parameters": [
      {
        "id": "sweeten",
        "default": 0
      }
    ]
  },
  {
    "id": "Swell",
    "description": "Swell is Dial-an-attack, like sidechaining.",
    "parameters": [
      {
        "id": "thresh",
        "default": 0.9
      },
      {
        "id": "swell",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "TPDFDither",
    "description": "TPDFDither is TPDF dither. With 16/24 bit output and a DeRez control.",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "TPDFWide",
    "description": "TPDFWide is still TPDF dither but better and wider. With 16/24 bit output and a DeRez control.",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "TakeCare",
    "description": "TakeCare is a lush chorus ensemble universe.",
    "parameters": [
      {
        "id": "speed",
        "default": 0.15
      },
      {
        "id": "rando",
        "default": 0.5
      },
      {
        "id": "depth",
        "default": 0.5
      },
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 0.5
      },
      {
        "id": "buffer",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Tape",
    "description": "Tape is simplified, all-purpose tape mojo: my personal jam.",
    "parameters": [
      {
        "id": "slam",
        "default": 0.5
      },
      {
        "id": "bump",
        "default": 0.5
      }
    ]
  },
  {
    "id": "TapeBias",
    "description": "TapeBias is a new piece of ToTape allowing you to underbias or overbias.",
    "parameters": [
      {
        "id": "bias",
        "default": 0.5
      }
    ]
  },
  {
    "id": "TapeDelay",
    "description": "TapeDelay is an old school tape echo with pitch swerve effects.",
    "parameters": [
      {
        "id": "dry",
        "default": 1
      },
      {
        "id": "wet",
        "default": 0
      },
      {
        "id": "delay",
        "default": 0.5
      },
      {
        "id": "feedbak",
        "default": 0
      },
      {
        "id": "lean_ft",
        "default": 1
      },
      {
        "id": "depth",
        "default": 0
      }
    ]
  },
  {
    "id": "TapeDelay2",
    "description": "TapeDelay2 is a new implementation of a flexible tape echo.",
    "parameters": [
      {
        "id": "time",
        "default": 1
      },
      {
        "id": "regen",
        "default": 0
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reso",
        "default": 0
      },
      {
        "id": "flutter",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "TapeDither",
    "description": "TapeDither is TPDF dither with noise like reel-to-reel tape.",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "TapeDust",
    "description": "TapeDust is just a special treble-erode noise, a ‘slew noise’ plugin.",
    "parameters": [
      {
        "id": "dust",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "TapeFat",
    "description": "TapeFat is the tone control from TapeDelay.",
    "parameters": [
      {
        "id": "lean_ft",
        "default": 1
      },
      {
        "id": "depth",
        "default": 0
      }
    ]
  },
  {
    "id": "TapeHack",
    "description": "TapeHack is a new dimension in tape realism, abstracted to software.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "TapeHack2",
    "description": "brings Airwindows tape to a new level.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Texturize",
    "description": "Texturize is a hidden-noise plugin for adding sonic texture to things.",
    "parameters": [
      {
        "id": "bright",
        "default": 0.5
      },
      {
        "id": "punchy",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "TexturizeMS",
    "description": "TexturizeMS is a hidden-noise plugin for adding mid-side sonic texture to things.",
    "parameters": [
      {
        "id": "bright_m",
        "default": 0.5
      },
      {
        "id": "punchy_m",
        "default": 0.5
      },
      {
        "id": "dry_wet_m",
        "default": 0.5
      },
      {
        "id": "bright_s",
        "default": 0.5
      },
      {
        "id": "punchy_s",
        "default": 0.5
      },
      {
        "id": "dry_wet_s",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Thunder",
    "description": "Thunder is a compressor that retains or exaggerates subsonic bass when you push it.",
    "parameters": [
      {
        "id": "thunder",
        "default": 0
      },
      {
        "id": "output_trim",
        "default": 1
      }
    ]
  },
  {
    "id": "ToTape5",
    "description": "ToTape5 is Airwindows analog tape emulation.",
    "parameters": [
      {
        "id": "louder",
        "default": 0.25
      },
      {
        "id": "softer",
        "default": 0
      },
      {
        "id": "fatter",
        "default": 0
      },
      {
        "id": "flutter",
        "default": 0
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "ToTape6",
    "description": "ToTape6 is Airwindows tape emulation for 2020!",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "soften",
        "default": 0.5
      },
      {
        "id": "head_b",
        "default": 0.5
      },
      {
        "id": "flutter",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "ToTape7",
    "description": "ToTape7 is Airwindows tape emulation with bias and Dubly.",
    "parameters": [
      {
        "id": "enc_amt",
        "default": 0.5
      },
      {
        "id": "enc_freq",
        "default": 0.5
      },
      {
        "id": "tape_drv",
        "default": 0.5
      },
      {
        "id": "flutter",
        "default": 0.5
      },
      {
        "id": "flut_spd",
        "default": 0.5
      },
      {
        "id": "bias",
        "default": 0.5
      },
      {
        "id": "head_bmp",
        "default": 0.5
      },
      {
        "id": "head_frq",
        "default": 0.5
      },
      {
        "id": "dec_amt",
        "default": 0.5
      },
      {
        "id": "dec_freq",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ToTape8",
    "description": "ToTape8 is Airwindows tape emulation with gain staging, bias and optimized Dubly!",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "tilt",
        "default": 0.5
      },
      {
        "id": "shape",
        "default": 0.5
      },
      {
        "id": "flutter",
        "default": 0.5
      },
      {
        "id": "flut_spd",
        "default": 0.5
      },
      {
        "id": "bias",
        "default": 0.5
      },
      {
        "id": "head_bmp",
        "default": 0.5
      },
      {
        "id": "head_frq",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ToTape9",
    "description": "ToTape9 is Airwindows tape emulation and brightness compression.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "tilt",
        "default": 0.5
      },
      {
        "id": "shape",
        "default": 0.5
      },
      {
        "id": "flutter",
        "default": 0.5
      },
      {
        "id": "flut_spd",
        "default": 0.5
      },
      {
        "id": "bias",
        "default": 0.5
      },
      {
        "id": "head_bmp",
        "default": 0.5
      },
      {
        "id": "head_frq",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ToVinyl4",
    "description": "ToVinyl4 is a vinyl-mastering simulator bringing several vinyl-type colors.",
    "parameters": [
      {
        "id": "mid_hi_p",
        "default": 0.203419
      },
      {
        "id": "side_hi_p",
        "default": 0.342405
      },
      {
        "id": "h_limit",
        "default": 0.32
      },
      {
        "id": "gv_wear",
        "default": 0.064
      }
    ]
  },
  {
    "id": "ToneSlant",
    "description": "ToneSlant is a super-transparent ‘tilt EQ’ with very low Q.",
    "parameters": [
      {
        "id": "voicing",
        "default": 0
      },
      {
        "id": "highs",
        "default": 0
      }
    ]
  },
  {
    "id": "TransDesk",
    "description": "TransDesk is more of a transistory, rock desk analog modeling.",
    "parameters": []
  },
  {
    "id": "TremoSquare",
    "description": "TremoSquare is a squarewave tremolo effect that only switches on zero crossings.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Tremolo",
    "description": "Tremolo is fluctuating saturation curves for a tubey tremolo.",
    "parameters": [
      {
        "id": "speed",
        "default": 0.5
      },
      {
        "id": "depth",
        "default": 1
      }
    ]
  },
  {
    "id": "Trianglizer",
    "description": "Trianglizer is a special waveshaper that can transform sines into triangles.",
    "parameters": [
      {
        "id": "tri_fat",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "TripleSpread",
    "description": "TripleSpread is a stereo tripler with extra wideness and GlitchShifter processing.",
    "parameters": [
      {
        "id": "spread",
        "default": 0.5
      },
      {
        "id": "tighten",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Tube",
    "description": "Tube is a tube style SoundBetterIzer using a new algorithm for analog modeling!",
    "parameters": [
      {
        "id": "tube",
        "default": 0
      }
    ]
  },
  {
    "id": "Tube2",
    "description": "extends Tube, with more sophisticated processing and input trim.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "tube",
        "default": 0.5
      }
    ]
  },
  {
    "id": "TubeDesk",
    "description": "TubeDesk is a tube recording console type tone coloring.",
    "parameters": []
  },
  {
    "id": "Ultralight",
    "description": "Ultralight is the most low-CPU matrix reverb I can make.",
    "parameters": [
      {
        "id": "rt60",
        "default": 0.65
      },
      {
        "id": "furnish",
        "default": 0.75
      },
      {
        "id": "solid_wl",
        "default": 0.75
      },
      {
        "id": "reflc_wl",
        "default": 0.75
      },
      {
        "id": "predlay",
        "default": 0.54
      },
      {
        "id": "dry_wet",
        "default": 0.5
      },
      {
        "id": "distnce",
        "default": 0
      }
    ]
  },
  {
    "id": "Ultralight2",
    "description": "Ultralight2 is more of the most low-CPU matrix reverb I can make.",
    "parameters": [
      {
        "id": "damping",
        "default": 0.65
      },
      {
        "id": "un_solid",
        "default": 0.75
      },
      {
        "id": "un_reflc",
        "default": 0.75
      },
      {
        "id": "predlay",
        "default": 0.54
      },
      {
        "id": "dry_wet",
        "default": 0.5
      },
      {
        "id": "distnce",
        "default": 0
      }
    ]
  },
  {
    "id": "UltrasonX",
    "description": "UltrasonX is a method for rolling your own Console-type systems with total control over your ultrasonic filtering.",
    "parameters": [
      {
        "id": "q",
        "default": 0.5
      }
    ]
  },
  {
    "id": "Ultrasonic",
    "description": "Ultrasonic is a very clean, plain, high quality supersonic filter, for using inside digital mixes.",
    "parameters": []
  },
  {
    "id": "UltrasonicLite",
    "description": "UltrasonicLite is just one stage of supersonic filter, for using inside digital mixes.",
    "parameters": []
  },
  {
    "id": "UltrasonicMed",
    "description": "UltrasonicMed is two stages of supersonic filter, for using inside digital mixes.",
    "parameters": []
  },
  {
    "id": "UnBox",
    "description": "UnBox is a distortion where only the harmonics that don't alias are allowed to distort.",
    "parameters": [
      {
        "id": "input",
        "default": 0.5
      },
      {
        "id": "un_box",
        "default": 0
      },
      {
        "id": "output",
        "default": 0.5
      }
    ]
  },
  {
    "id": "VariMu",
    "description": "VariMu is a more organic variation on Pressure (a compressor).",
    "parameters": [
      {
        "id": "intensty",
        "default": 0
      },
      {
        "id": "speed",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "VerbSevens",
    "description": "VerbSevens is a calibrated reference reverb plugin for reverb matrices.",
    "parameters": []
  },
  {
    "id": "VerbSixes",
    "description": "VerbSixes is a calibrated reference reverb plugin for Householder matrices.",
    "parameters": []
  },
  {
    "id": "VerbThic",
    "description": "VerbThic is a classic artificial reverb for being opaque and textured.",
    "parameters": [
      {
        "id": "replace",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 1
      },
      {
        "id": "filter",
        "default": 1
      },
      {
        "id": "wider",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "VerbTiny",
    "description": "VerbTiny is a classic artificial reverb that expands reverb shape.",
    "parameters": [
      {
        "id": "replace",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 1
      },
      {
        "id": "filter",
        "default": 1
      },
      {
        "id": "wider",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Verbity",
    "description": "Verbity is a dual-mono reverb, which uses feedforward reverb topology.",
    "parameters": [
      {
        "id": "bigness",
        "default": 0.25
      },
      {
        "id": "longness",
        "default": 0
      },
      {
        "id": "darkness",
        "default": 0.25
      },
      {
        "id": "wetness",
        "default": 0.25
      }
    ]
  },
  {
    "id": "Verbity2",
    "description": "adds stereo crossmodulation and expands Verbity's feedforward reverb topology.",
    "parameters": [
      {
        "id": "rm_size",
        "default": 0.5
      },
      {
        "id": "sustain",
        "default": 0.5
      },
      {
        "id": "mulch",
        "default": 0.5
      },
      {
        "id": "wetness",
        "default": 1
      }
    ]
  },
  {
    "id": "Vibrato",
    "description": "lets you vibrato, chorus, flange, and make odd FM noises.",
    "parameters": [
      {
        "id": "speed",
        "default": 0.3
      },
      {
        "id": "depth",
        "default": 0
      },
      {
        "id": "fmspeed",
        "default": 0.4
      },
      {
        "id": "fmdepth",
        "default": 0
      },
      {
        "id": "inv_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "VinylDither",
    "description": "VinylDither is a high-performance dither that converts digital noise to ‘groove noise’.",
    "parameters": [
      {
        "id": "quant",
        "default": 1
      },
      {
        "id": "de_rez",
        "default": 0
      }
    ]
  },
  {
    "id": "VoiceOfTheStarship",
    "description": "VoiceOfTheStarship is a deep noise tone source.",
    "parameters": [
      {
        "id": "filter",
        "default": 0.5
      },
      {
        "id": "algrthm",
        "default": 0
      }
    ]
  },
  {
    "id": "VoiceTrick",
    "description": "lets you record vocals while monitoring over speakers.",
    "parameters": [
      {
        "id": "tone",
        "default": 1
      }
    ]
  },
  {
    "id": "Weave",
    "description": "Airwindows Weave.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "smooth",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "Weight",
    "description": "Weight is a very accurate sub-bass boost based on Holt.",
    "parameters": [
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "weight",
        "default": 0
      }
    ]
  },
  {
    "id": "Wider",
    "description": "Wider is Airwindows stereo space shaping.",
    "parameters": [
      {
        "id": "width",
        "default": 0.5
      },
      {
        "id": "center",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Wolfbot",
    "description": "Wolfbot is an aggressive Kalman bandpass with evil in its heart.",
    "parameters": []
  },
  {
    "id": "WoodenBox",
    "description": "WoodenBox is like a miniature reverb for converting DI to acoustic.",
    "parameters": [
      {
        "id": "select",
        "default": 0.5
      },
      {
        "id": "reso",
        "default": 0.5
      },
      {
        "id": "depth",
        "default": 0.5
      }
    ]
  },
  {
    "id": "WoodenChest",
    "description": "Airwindows WoodenChest.",
    "parameters": [
      {
        "id": "select",
        "default": 0
      },
      {
        "id": "reso",
        "default": 0.5
      },
      {
        "id": "depth",
        "default": 0.5
      }
    ]
  },
  {
    "id": "X2Buss",
    "description": "X2Buss is an updated version of the buss processing from ConsoleX2.",
    "parameters": [
      {
        "id": "high",
        "default": 0.5
      },
      {
        "id": "hmid",
        "default": 0.5
      },
      {
        "id": "lmid",
        "default": 0.5
      },
      {
        "id": "bass",
        "default": 0.5
      },
      {
        "id": "high_f",
        "default": 0.5
      },
      {
        "id": "hmid_f",
        "default": 0.5
      },
      {
        "id": "lmid_f",
        "default": 0.5
      },
      {
        "id": "bass_f",
        "default": 0.5
      },
      {
        "id": "thresh",
        "default": 1
      },
      {
        "id": "fader",
        "default": 0.5
      }
    ]
  },
  {
    "id": "XBandpass",
    "description": "XBandpass is a distorted digital EQ, inspired by retro sampler DSP.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "nuke",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "XHighpass",
    "description": "XHighpass is a distorted digital EQ, inspired by retro sampler DSP.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "freq",
        "default": 1
      },
      {
        "id": "nuke",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "XLowpass",
    "description": "XLowpass is a distorted digital EQ, inspired by retro sampler DSP.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "freq",
        "default": 1
      },
      {
        "id": "nuke",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "XNotch",
    "description": "XNotch is a distorted digital EQ, not as glitchy as the others.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "freq",
        "default": 1
      },
      {
        "id": "nuke",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "XRegion",
    "description": "XRegion is distorted staggered bandpasses, for extreme soundmangling.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.5
      },
      {
        "id": "first",
        "default": 0.5
      },
      {
        "id": "last",
        "default": 0.5
      },
      {
        "id": "nuke",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "YBandpass",
    "description": "YBandpass is soft and smooth to nasty, edgy texture-varying filtering.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reson8",
        "default": 0.1
      },
      {
        "id": "res_edge",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "YHighpass",
    "description": "YHighpass is soft and smooth to nasty, edgy texture-varying filtering.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reson8",
        "default": 0.1
      },
      {
        "id": "res_edge",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "YLowpass",
    "description": "YLowpass is soft and smooth to nasty, edgy texture-varying filtering.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reson8",
        "default": 0.1
      },
      {
        "id": "res_edge",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "YNotBandpass",
    "description": "YNotBandpass is soft and smooth to nasty, edgy texture-varying filtering, no control smoothing.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reson8",
        "default": 0.1
      },
      {
        "id": "res_edge",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "YNotHighpass",
    "description": "YNotHighpass is soft and smooth to nasty, edgy texture-varying filtering, no control smoothing.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reson8",
        "default": 0.1
      },
      {
        "id": "res_edge",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "YNotLowpass",
    "description": "YNotLowpass is soft and smooth to nasty, edgy texture-varying filtering, no control smoothing.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reson8",
        "default": 0.1
      },
      {
        "id": "res_edge",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "YNotNotch",
    "description": "YNotNotch is soft and smooth to nasty, edgy texture-varying filtering, no control smoothing.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reson8",
        "default": 0.1
      },
      {
        "id": "res_edge",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "YNotch",
    "description": "YNotch is soft and smooth to nasty, edgy texture-varying filtering.",
    "parameters": [
      {
        "id": "gain",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "reson8",
        "default": 0.1
      },
      {
        "id": "res_edge",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "ZAcidLowpass",
    "description": "ZAcidLowpass is like if an e6400 went insane and grew shark teeth.",
    "parameters": [
      {
        "id": "cutoff",
        "default": 0.5
      },
      {
        "id": "over",
        "default": 0
      },
      {
        "id": "under",
        "default": 1
      },
      {
        "id": "meltdwn",
        "default": 0
      },
      {
        "id": "drive",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "ZBandpass",
    "description": "ZBandpass is a bandpass made to sound and act like the Emu e6400 Ultra bandpass.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "poles",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ZBandpass2",
    "description": "acts more like the Emu e6400 Ultra bandpass in motion, with control smoothing.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "poles",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ZHighpass",
    "description": "ZHighpass is a highpass made to sound and act like the Emu e6400 Ultra highpass.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "poles",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ZHighpass2",
    "description": "acts more like the Emu e6400 Ultra highpass in motion, with control smoothing.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "poles",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ZLowpass",
    "description": "ZLowpass is a lowpass made to sound and act like the Emu e6400 Ultra lowpass.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "poles",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ZLowpass2",
    "description": "acts more like the Emu e6400 Ultra lowpass in motion, with control smoothing.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "poles",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ZNotch",
    "description": "ZNotch is a notch filter made to sound and act like the Emu e6400 Phaser.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "poles",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ZNotch2",
    "description": "acts more like the Emu e6400 Ultra phaser in motion, with control smoothing.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "freq",
        "default": 0.5
      },
      {
        "id": "output",
        "default": 1
      },
      {
        "id": "poles",
        "default": 0.5
      }
    ]
  },
  {
    "id": "ZOutputStage",
    "description": "ZOutputStage is the output clipping from the Emu e6400 style Z filters.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "output",
        "default": 1
      }
    ]
  },
  {
    "id": "ZRegion",
    "description": "ZRegion is an Emu e6400 style Airwindows Region filter.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "first",
        "default": 0.5
      },
      {
        "id": "last",
        "default": 0.5
      },
      {
        "id": "poles",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "ZRegion2",
    "description": "ZRegion2 is an Emu e6400 style Airwindows Region filter, with control smoothing.",
    "parameters": [
      {
        "id": "input",
        "default": 0.1
      },
      {
        "id": "first",
        "default": 0.5
      },
      {
        "id": "last",
        "default": 0.5
      },
      {
        "id": "poles",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "Zoom",
    "description": "Zoom is a bank of Density-like waveshapers for subtly modulating peak energy.",
    "parameters": [
      {
        "id": "zoom",
        "default": 0.5
      }
    ]
  },
  {
    "id": "curve",
    "description": "curve is the simplest, purest form of Recurve with no extra boosts.",
    "parameters": []
  },
  {
    "id": "kAlienSpaceship",
    "description": "kAlienSpaceship is an unreal realistic reverb.",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 0.5
      },
      {
        "id": "filter",
        "default": 0.5
      },
      {
        "id": "early_rf",
        "default": 0.5
      },
      {
        "id": "positin",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kBeyond",
    "description": "kBeyond is a recital hall.",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 1
      },
      {
        "id": "filter",
        "default": 0.5
      },
      {
        "id": "early_rf",
        "default": 0.5
      },
      {
        "id": "predlay",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kCathedral",
    "description": "kCathedral is a giant reverby space.",
    "parameters": [
      {
        "id": "wetness",
        "default": 1
      }
    ]
  },
  {
    "id": "kCathedral2",
    "description": "kCathedral2 is a giant reverby space modeled after the Bricasti Cathedral.",
    "parameters": [
      {
        "id": "wetness",
        "default": 1
      }
    ]
  },
  {
    "id": "kCathedral3",
    "description": "kCathedral3 is a giant cathedral-like space using Bezier undersampling.",
    "parameters": [
      {
        "id": "top_d_b",
        "default": 0.5
      },
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "de_rez",
        "default": 1
      },
      {
        "id": "predlay",
        "default": 0
      },
      {
        "id": "wetness",
        "default": 0.25
      }
    ]
  },
  {
    "id": "kCathedral4",
    "description": "kCathedral4 is the Cathedral sound expressed as distant space.",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 1
      },
      {
        "id": "filter",
        "default": 0.5
      },
      {
        "id": "early_rf",
        "default": 0.5
      },
      {
        "id": "predlay",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kCathedral5",
    "description": "lets you place yourself anywhere you like in the space.",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 0.5
      },
      {
        "id": "filter",
        "default": 0.24
      },
      {
        "id": "early_rf",
        "default": 0.5
      },
      {
        "id": "positin",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kChamberAR",
    "description": "kChamberAR is a take on tape echo into chamber echo.",
    "parameters": [
      {
        "id": "input",
        "default": 1
      },
      {
        "id": "delay",
        "default": 0.5
      },
      {
        "id": "regen",
        "default": 0
      },
      {
        "id": "low_cut",
        "default": 0
      },
      {
        "id": "wetness",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kCosmos",
    "description": "kCosmos is infinite space ambient, or titanic hall.",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 1
      },
      {
        "id": "filter",
        "default": 0.5
      },
      {
        "id": "early_rf",
        "default": 0.5
      },
      {
        "id": "predlay",
        "default": 0
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kCyberCity",
    "description": "brings live atmosphere to deep reverb.",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "positin",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kGuitarHall",
    "description": "accentuates loud midrange skronk!",
    "parameters": [
      {
        "id": "top_d_b",
        "default": 0.5
      },
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "de_rez",
        "default": 1
      },
      {
        "id": "predlay",
        "default": 0
      },
      {
        "id": "wetness",
        "default": 0.25
      }
    ]
  },
  {
    "id": "kGuitarHall2",
    "description": "puts things in a Loud Room.",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 0.5
      },
      {
        "id": "filter",
        "default": 0.5
      },
      {
        "id": "early_rf",
        "default": 0.5
      },
      {
        "id": "positin",
        "default": 0.5
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kPlate140",
    "description": "kPlate140 is a next-generation Airwindows plate reverb.",
    "parameters": [
      {
        "id": "input",
        "default": 1
      },
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "de_rez",
        "default": 1
      },
      {
        "id": "predlay",
        "default": 0
      },
      {
        "id": "wetness",
        "default": 0.25
      }
    ]
  },
  {
    "id": "kPlate240",
    "description": "kPlate240 is for the texture of smaller, gold foil reverb.",
    "parameters": [
      {
        "id": "input",
        "default": 1
      },
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "de_rez",
        "default": 1
      },
      {
        "id": "predlay",
        "default": 0
      },
      {
        "id": "wetness",
        "default": 0.25
      }
    ]
  },
  {
    "id": "kPlateA",
    "description": "kPlateA is a plate reverb, not unlike its namesake atop Abbey Road.",
    "parameters": [
      {
        "id": "input_pad",
        "default": 1
      },
      {
        "id": "damping",
        "default": 0.5
      },
      {
        "id": "low_cut",
        "default": 1
      },
      {
        "id": "predelay",
        "default": 0
      },
      {
        "id": "wetness",
        "default": 0.25
      }
    ]
  },
  {
    "id": "kPlateB",
    "description": "kPlateB is a plate reverb, not unlike its namesake atop Abbey Road.",
    "parameters": [
      {
        "id": "input_pad",
        "default": 1
      },
      {
        "id": "damping",
        "default": 0.5
      },
      {
        "id": "low_cut",
        "default": 1
      },
      {
        "id": "predelay",
        "default": 0
      },
      {
        "id": "wetness",
        "default": 0.25
      }
    ]
  },
  {
    "id": "kPlateC",
    "description": "kPlateC is a plate reverb, not unlike its namesake atop Abbey Road.",
    "parameters": [
      {
        "id": "input_pad",
        "default": 1
      },
      {
        "id": "damping",
        "default": 0.5
      },
      {
        "id": "low_cut",
        "default": 1
      },
      {
        "id": "predelay",
        "default": 0
      },
      {
        "id": "wetness",
        "default": 0.25
      }
    ]
  },
  {
    "id": "kPlateD",
    "description": "kPlateD is a plate reverb, not unlike its namesake atop Abbey Road.",
    "parameters": [
      {
        "id": "input_pad",
        "default": 1
      },
      {
        "id": "damping",
        "default": 0.5
      },
      {
        "id": "low_cut",
        "default": 1
      },
      {
        "id": "predelay",
        "default": 0
      },
      {
        "id": "wetness",
        "default": 0.25
      }
    ]
  },
  {
    "id": "kRockstar",
    "description": "kRockstar is a realistic hall reverb that blends very well.",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "positin",
        "default": 1
      },
      {
        "id": "down_rez",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kRockstar2",
    "description": "kRockstar2 is a realistic hall reverb using a new matrix!",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "positin",
        "default": 0.75
      },
      {
        "id": "down_rez",
        "default": 1
      },
      {
        "id": "distnce",
        "default": 0.25
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kStation",
    "description": "kStation is a realistic small room modeled after David Bowie's vocal reverb.",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 0.5
      },
      {
        "id": "filter",
        "default": 0.5
      },
      {
        "id": "early_rf",
        "default": 0.5
      },
      {
        "id": "positin",
        "default": 0.9
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "kWoodRoom",
    "description": "kWoodRoom is a small wooden performing space.",
    "parameters": [
      {
        "id": "regen",
        "default": 0.5
      },
      {
        "id": "derez",
        "default": 0.5
      },
      {
        "id": "filter",
        "default": 0.25
      },
      {
        "id": "early_rf",
        "default": 0.5
      },
      {
        "id": "positin",
        "default": 0.75
      },
      {
        "id": "dry_wet",
        "default": 0.5
      }
    ]
  },
  {
    "id": "uLawDecode",
    "description": "uLawDecode is a Console-like encode/decode pair, but much more extreme.",
    "parameters": [
      {
        "id": "gain",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  },
  {
    "id": "uLawEncode",
    "description": "uLawEncode is a Console-like encode/decode pair, but much more extreme.",
    "parameters": [
      {
        "id": "gain",
        "default": 1
      },
      {
        "id": "dry_wet",
        "default": 1
      }
    ]
  }
] as const;
export const AIRWINDOWS_PLUGIN_BY_ID = new Map(AIRWINDOWS_PLUGINS.map((plugin) => [plugin.id, plugin]));

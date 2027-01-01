export interface VideoPoster {
  readonly id: string;
  readonly index: number;
  readonly numeral: string;
  readonly title: string;
  readonly src: string;
}

export interface AudioTrack {
  readonly id: string;
  readonly title: string;
  readonly src: string;
}

export const VIDEO_POSTERS: readonly VideoPoster[] = [
  { id: '01-earthrise', index: 1, numeral: 'no. i', title: 'Earth Rise', src: '/videos/01_earthrise.mp4' },
  { id: '02-ember-cradle', index: 2, numeral: 'no. ii', title: 'Ember Cradle', src: '/videos/02_ember_cradle.mp4' },
  { id: '03-pluto', index: 3, numeral: 'no. iii', title: 'Pluto Drift', src: '/videos/03_pluto.mp4' },
  { id: '04-jupiter', index: 4, numeral: 'no. iv', title: 'Great Storm', src: '/videos/04_jupiter.mp4' },
  { id: '05-neptune', index: 5, numeral: 'no. v', title: 'Neptune Rim', src: '/videos/05_neptune.mp4' },
  { id: '06-moon', index: 6, numeral: 'no. vi', title: 'Moon', src: '/videos/06_moon.mp4' },
  { id: '07-solaris-veil', index: 7, numeral: 'no. vii', title: 'Solaris Veil', src: '/videos/07_solaris_veil.mp4' },
  { id: '08-aether-drift', index: 8, numeral: 'no. viii', title: 'Aether Drift', src: '/videos/08_aether_drift.mp4' },
  { id: '09-cinder-halo', index: 9, numeral: 'no. ix', title: 'Cinder Halo', src: '/videos/09_cinder_halo.mp4' },
  { id: '10-verdant-mist', index: 10, numeral: 'no. x', title: 'Verdant Mist', src: '/videos/10_verdant_mist.mp4' },
  { id: '11-pearl-eclipse', index: 11, numeral: 'no. xi', title: 'Pearl Eclipse', src: '/videos/11_pearl_eclipse.mp4' },
  { id: '12-carina-veil', index: 12, numeral: 'no. xii', title: 'Carina Veil', src: '/videos/12_carina_veil.mp4' },
  { id: '13-moss-circuit', index: 13, numeral: 'no. xiii', title: 'Moss Circuit', src: '/videos/13_moss_circuit.mp4' },
  { id: '14-cobalt-spore', index: 14, numeral: 'no. xiv', title: 'Cobalt Spore', src: '/videos/14_cobalt_spore.mp4' },
  { id: '15-vermilion-oil', index: 15, numeral: 'no. xv', title: 'Vermilion Oil', src: '/videos/15_vermilion_oil.mp4' },
  { id: '16-sulfur-bloom', index: 16, numeral: 'no. xvi', title: 'Sulfur Bloom', src: '/videos/16_sulfur_bloom.mp4' },
  { id: '17-blind-noon', index: 17, numeral: 'no. xvii', title: 'Blind Noon', src: '/videos/17_blind_noon.mp4' },
  { id: '18-door-wedge', index: 18, numeral: 'no. xviii', title: 'Door Wedge', src: '/videos/18_door_wedge.mp4' },
  { id: '19-arch-beam', index: 19, numeral: 'no. xix', title: 'Arch Beam', src: '/videos/19_arch_beam.mp4' },
  { id: '20-solar-arc', index: 20, numeral: 'no. xx', title: 'Solar Arc', src: '/videos/20_solar_arc.mp4' },
  { id: '21-carrara-veil', index: 21, numeral: 'no. xxi', title: 'Carrara Veil', src: '/videos/21_carrara_veil.mp4' },
  { id: '22-travertine-sand', index: 22, numeral: 'no. xxii', title: 'Travertine Sand', src: '/videos/22_travertine_sand.mp4' },
  { id: '23-pietra-slate', index: 23, numeral: 'no. xxiii', title: 'Pietra Slate', src: '/videos/23_pietra_slate.mp4' },
  { id: '24-bardiglio-mist', index: 24, numeral: 'no. xxiv', title: 'Bardiglio Mist', src: '/videos/24_bardiglio_mist.mp4' },
  { id: '25-blue-bahia', index: 25, numeral: 'no. xxv', title: 'Blue Bahia', src: '/videos/25_blue_bahia.mp4' },
  { id: '26-patagonia-gold', index: 26, numeral: 'no. xxvi', title: 'Patagonia Gold', src: '/videos/26_patagonia_gold.mp4' },
  { id: '27-rosso-alicante', index: 27, numeral: 'no. xxvii', title: 'Rosso Alicante', src: '/videos/27_rosso_alicante.mp4' },
  { id: '28-emerald-onyx', index: 28, numeral: 'no. xxviii', title: 'Emerald Onyx', src: '/videos/28_emerald_onyx.mp4' },
  { id: '29-kiln-wave', index: 29, numeral: 'no. xxix', title: 'Kiln Wave', src: '/videos/29_kiln_wave.mp4' },
  { id: '30-ochre-tide', index: 30, numeral: 'no. xxx', title: 'Ochre Tide', src: '/videos/30_ochre_tide.mp4' },
  { id: '31-moss-drift', index: 31, numeral: 'no. xxxi', title: 'Moss Drift', src: '/videos/31_moss_drift.mp4' },
  { id: '32-sepia-fold', index: 32, numeral: 'no. xxxii', title: 'Sepia Fold', src: '/videos/32_sepia_fold.mp4' },
  { id: '33-reed-cobalt', index: 33, numeral: 'no. xxxiii', title: 'Reed Cobalt', src: '/videos/33_reed_cobalt.mp4' },
  { id: '34-frost-reed', index: 34, numeral: 'no. xxxiv', title: 'Frost Reed', src: '/videos/34_frost_reed.mp4' },
  { id: '35-rose-reed', index: 35, numeral: 'no. xxxv', title: 'Rose Reed', src: '/videos/35_rose_reed.mp4' },
  { id: '36-jade-reed', index: 36, numeral: 'no. xxxvi', title: 'Jade Reed', src: '/videos/36_jade_reed.mp4' },
  { id: '37-oil-spectrum', index: 37, numeral: 'no. xxxvii', title: 'Oil Spectrum', src: '/videos/37_oil_spectrum.mp4' },
  { id: '38-cobalt-smear', index: 38, numeral: 'no. xxxviii', title: 'Cobalt Smear', src: '/videos/38_cobalt_smear.mp4' },
  { id: '39-solar-ribbon', index: 39, numeral: 'no. xxxix', title: 'Solar Ribbon', src: '/videos/39_solar_ribbon.mp4' },
  { id: '40-acid-slip', index: 40, numeral: 'no. xl', title: 'Acid Slip', src: '/videos/40_acid_slip.mp4' },
  { id: '41-dark-fantasy', index: 41, numeral: 'no. xli', title: 'Dark Fantasy', src: '/videos/41_dark_fantasy.mp4' },
  { id: '42-dark-side', index: 42, numeral: 'no. xlii', title: 'Dark Side', src: '/videos/42_dark_side.mp4' },
  { id: '43-in-rainbows', index: 43, numeral: 'no. xliii', title: 'In Rainbows', src: '/videos/43_in_rainbows.mp4' },
  { id: '44-unknown-pleasures', index: 44, numeral: 'no. xliv', title: 'Unknown Pleasures', src: '/videos/44_unknown_pleasures.mp4' },
] as const;

export const AUDIO_PLAYLIST: readonly AudioTrack[] = [
  { id: 'rose-part-i', title: 'Rose, Part I', src: '/audio/01_rose_part_i.m4a' },
  { id: 'eternal-bliss', title: 'Eternal Bliss', src: '/audio/02_eternal_bliss.m4a' },
  { id: 'fontaine', title: 'Fontaine', src: '/audio/03_fontaine.m4a' },
  { id: 'rose-part-ii', title: 'Rose, Part II', src: '/audio/04_rose_part_ii.m4a' },
  { id: 'letter-for-someone', title: 'Letter for Someone', src: '/audio/05_letter_for_someone.m4a' },
  { id: 'longings', title: 'Longings', src: '/audio/06_longings.m4a' },
] as const;

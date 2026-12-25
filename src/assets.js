const CLOUD = "https://res.cloudinary.com/dutme5k4r/image/upload";

/** Cloudinary transform: cap width, auto quality + format. */
const img = (path, width = 1600) =>
  `${CLOUD}/w_${width},c_limit,q_auto,f_auto/${path}`;

export const AUDIO =
  "https://res.cloudinary.com/dutme5k4r/video/upload/v1798215960/Libera_-_Carol_of_the_Bells_New_dol867.mp3";

/**
 * Keys are semantic, not filenames. Each key is used at least once
 * in the LAYOUT in App.jsx; most are reused across chapters.
 */
export const A = {
  // --- atmospheric / background plates -------------------------------
  arrivalA: img("v1798215950/image_20261225_191954_nbtxzv.jpg"),
  arrivalB: img("v1798215950/image_20261225_191955_gsifct.jpg"),
  arrivalC: img("v1798215950/image_20261225_191955_1_lpzlfn.jpg"),
  skyA: img("v1798220445/image_20261225_194446_1_no9dbr.jpg"),
  skyB: img("v1798220444/image_20261225_194451_f8bjjf.jpg"),

  // --- tree chapter ---------------------------------------------------
  treeA: img("v1798220439/image_20261225_194703_sy0ci6.jpg"),
  treeB: img("v1798220437/image_20261225_194657_y79hiu.jpg"),
  treeC: img("v1798220434/image_20261225_194704_lujzza.jpg"),

  // --- christmas chapter ----------------------------------------------
  xmasA: img("v1798220419/image_20261225_200656_l9uldi.jpg"),
  xmasB: img("v1798220420/image_20261225_200656_1_ipgbpy.jpg"),
  xmasC: img("v1798220421/image_20261225_200654_coeqtv.jpg"),

  // --- aurora / portal atmosphere -------------------------------------
  aurora: img("v1798220414/image_20261225_203215_kjbbf3.jpg"),

  // --- new year 2027 --------------------------------------------------
  nyBg: img("v1798220412/image_20261225_203907_qulg83.jpg"),
  nyA: img("v1798220412/image_20261225_203400_xiwzgx.jpg"),
  nyB: img("v1798220413/image_20261225_203401_1_e5a74j.jpg"),
  nyC: img("v1798220413/image_20261225_203403_me7opm.jpg"),
  nyD: img("v1798220412/image_20261225_203450_mslloq.jpg"),
  nyE: img("v1798220412/image_20261225_203445_f4dah7.jpg"),
  nyF: img("v1798220412/image_20261225_203739_1_kpjvza.jpg"),

  // --- cutouts --------------------------------------------------------
  mountains4: img("v1798220441/mountains4_cutout_ei8az9.png"),
  mountains1: img("v1798220441/mountains1_cutout_toplfs.png"),
  pine4: img("v1798220443/pineline4_cutout_gfglgh.png"),
  pine2: img("v1798220444/pineline2_cutout_jpewhx.png"),
  moon: img("v1798220483/moon1_mask_cutout_wcfyvj.png"),

  galaxy2: img("v1798220477/galaxy_ornament2_cutout_fsa89y.png"),
  galaxy4: img("v1798220473/galaxy_ornament4_cutout_izyows.png"),
  galaxy1: img("v1798220472/galaxy_ornament1_cutout_m9ysjg.png"),
  galaxy3: img("v1798220468/galaxy_ornament3_cutout_w48xvs.png"),

  orn4: img("v1798220460/ornament4_cutout_nrjqyg.png"),
  orn1: img("v1798220463/ornament1_cutout_ikmb5a.png"),
  orn3: img("v1798220467/ornament3_cutout_okjbtt.png"),

  gift3: img("v1798220458/gift3_cutout_ijgfyk.png"),
  gift4: img("v1798220456/gift4_cutout_syd1bh.png"),
  gift1: img("v1798220456/gift1_cutout_ixeh9i.png"),

  star3: img("v1798220451/star3_mask_cutout_uiy66u.png"),
  star4: img("v1798220454/star4_cutout_sujvps.png"),

  reindeer1: img("v1798220433/reindeer1_cutout_neacji.png"),
  reindeer2: img("v1798220430/reindeer2_cutout_hboz3v.png"),
  reindeer3: img("v1798220430/reindeer3_cutout_ndmrwu.png"),
  reindeer4: img("v1798220429/reindeer4_cutout_izt32l.png"),

  snowglobe: img("v1798220431/snowglobe4_cutout_rmnlmf.png"),

  sleigh2: img("v1798220431/sleigh2_mask_cutout_a5qob4.png"),
  sleigh1: img("v1798220427/sleigh1_mask_cutout_ilolav.png"),
  sleigh4: img("v1798220425/sleigh4_cutout_ecmgje.png"),

  wreath: img("v1798220429/wreath2_cutout_r8wzno.png"),
};
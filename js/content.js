// Everything the city says about Viveka's work lives in this one file.
// Facts come from the research portfolio (srv-resesrch-portfolio). Edit here and the whole city updates.

export const SITE = 'https://srv-resesrch-portfolio.vercel.app';
export const GITHUB = 'https://github.com/ebxc-7s13';

export const PERSON = {
  name: 'Raja Viveka Vardhan Siluveru', short: 'S. R. V. Vardhan', mark: 'SRV',
  role: 'Biomedical engineer and researcher',
  tagline: 'From instrument to insight',
  place: 'Centre for Healthcare Science and Technology, IIEST Shibpur',
  bio: 'My research addresses the critical need for accessible, non-invasive diagnostic tools, particularly for resource-limited settings where conventional biopsy-based methods are impractical. I develop complete experimental systems from hardware instrumentation through computational analysis.',
  philosophy: 'I believe the most impactful research develops complete systems, from the physical measurement instrument through the computational pipeline to the clinical decision. My work aims to bridge the gap between laboratory research and deployable diagnostic tools, particularly for communities that need them most.',
  open: 'Open to research collaborations in biomedical imaging, optical diagnostics, and AI-driven medical applications.',
  education: [
    ['M.Tech, Biomedical Engineering', 'IIEST Shibpur, 2024 to 2026', 'CGPA 9.93/10, University Gold Medallist. Supervisor: Dr. Ananya Barui.'],
    ['B.Tech, Biomedical Engineering', 'NIT Rourkela, 2018 to 2022', 'CGPA 8.55/10. Thesis supervisor: Dr. J. Sivaraman.'],
  ],
  themes: [
    ['Biomedical imaging and digital cytology', 'Label-free autofluorescence microscopy, confocal imaging and multispectral imaging for non-invasive cancer screening at the single-cell level.'],
    ['AI for medical diagnosis', 'Denoising networks, synthetic augmentation and interpretable classifiers for automated disease detection from imaging data.'],
    ['Signal and image processing', 'Wavelet-domain methods, frequency-aware denoising, morphological feature extraction and biosignal analysis.'],
    ['Microgravity simulation systems', 'IoT-enabled clinostat and RPM platforms for space biology, mechanotransduction and microfluidic research.'],
    ['Medical instrumentation and prototyping', 'Portable LED autofluorescence microscopes, ROS 2 sensor-fusion systems and embedded edge-AI devices.'],
    ['Robotics and embedded systems', 'ROS 2 packages, Raspberry Pi instruments, stepper-motor control and real-time sensor integration.'],
  ],
};

// colour = the emission channel each floor borrows for its light
export const PROJECTS = [
  {
    id: 'oral', floor: 1, slug: 'oral-cancer-afi', name: 'Oral cancer screening', color: '#ff5a5f', status: 'Under review',
    title: 'Non-Invasive AI Framework for Oral Cancer Detection via Autofluorescence Imaging',
    hook: 'Cells glow on their own. This pipeline reads that glow to flag oral cancer risk without a biopsy.',
    problem: 'Oral cancer accounts for about 1.9% of annual cancer deaths worldwide, with a 5-year survival rate of only 50–55%. Diagnosis relies on invasive biopsy, which is slow, needs staining and varies between observers.',
    approach: 'One quality-controlled pipeline: multispectral confocal acquisition at 405/488/638 nm, FASCANet denoising, StyleGAN2-ADA synthetic augmentation, automated quality control, the AFiS-Net dual-branch classifier, and independent risk screening on unseen cohorts.',
    hardware: 'Leica STELLARIS 5 confocal microscope. Blue 410–480 nm, green 490–600 nm, red 650–750 nm emission bands.',
    results: 'Macro F1 0.879 ± 0.035 and AUC 0.948 ± 0.029 under ROI-grouped 5-fold cross-validation. On unseen cells, cancer probability rose in order from normal to smoker to cancer (Spearman ρ = 0.857).',
    key: 'A complete pipeline from acquisition to risk screening that supports triage. It is not a replacement for biopsy or histopathology.',
    stats: [['0.948', 'AUC'], ['0.879', 'Macro F1'], ['ρ 0.857', 'Risk ordering'], ['215 / 2,000', 'Synthetic images kept']],
    media: [
      ['oral-workflow', 'Complete research pipeline: confocal acquisition through denoising, augmentation, classification and independent screening.'],
      ['oral-progression', 'Ordered normal, smoker, cancer probability from independent risk screening.'],
      ['oral-raw', 'Raw and denoised spectral-channel images across the study groups.'],
      ['ms-synthetic', 'Raw and synthetic fluorescence images for normal and cancer groups.'],
      ['ms-classifiers', 'Classifier comparison: macro F1, AUC and cancer sensitivity.'],
      ['ms-gan', 'Image quality comparison for synthetic augmentation methods.'],
      ['ms-litdl', 'Literature comparison of deep-learning methods for oral cancer classification.'],
      ['ms-litgan', 'Literature comparison of generative methods used for autofluorescence imaging.'],
    ],
    chart: { title: 'Macro F1 and AUC by classifier', unit: '', min: .8, max: 1, series: ['Macro F1', 'AUC'], rows: [['Hybrid', .879, .948], ['Transformer', .873, .942], ['Conv–Attention', .860, .934], ['ResNet-50', .851, .939]] },
  },
  {
    id: 'fascanet', floor: 2, slug: 'fascanet-denoising', name: 'FASCANet denoising', color: '#38e1a4', status: 'Under review',
    title: 'FASCANet: Frequency-Aware Spatial Cross-Attention Denoising for Label-Free Oral Cancer Screening',
    hook: 'Splits an image into fine and coarse waves, cleans each one, and never needs a clean reference photo.',
    problem: 'Autofluorescence from oral cells is extremely weak, so shot noise and read noise bury the signal. Existing methods either smooth away metabolic texture or need clean reference images that nobody can acquire in the clinic.',
    approach: 'A single-level db2 wavelet transform separates low and high frequencies. Two residual branches clean them in parallel, linked by a Spatial Cross-Attention module, then an inverse transform rebuilds the image.',
    hardware: 'GPU training pipeline. 96 channels per branch, 6 residual blocks, trained with the Noisier2Noise protocol.',
    results: 'PSNR 38.79 ± 2.30 dB and SSIM 0.90 ± 0.04 under mixed Poisson-Gaussian noise. Downstream cancer precision rose from 0.86 to 0.96 and specificity from 0.94 to 0.98.',
    key: 'Noise-supervised wavelet denoising designed for label-free autofluorescence, preserving the optical NADH/FAD redox-ratio ordering across groups.',
    stats: [['38.79 dB', 'PSNR'], ['0.90', 'SSIM'], ['0.86 → 0.96', 'Cancer precision'], ['0', 'Clean references']],
    media: [
      ['oral-model', 'FASCANet architecture with wavelet and residual branches.'],
      ['oral-noise', 'Noise characterisation: local variance, raw and denoised cells, and intensity profiles.'],
      ['oral-raw', 'Raw and denoised spectral-channel images across the study groups.'],
      ['oral-redox', 'Redox ratio ordering preserved after denoising.'],
      ['ms-tables', 'Denoising image quality and classification performance tables.'],
      ['ms-lowsnr', 'Low contrast and noisy autofluorescence images, with sources of noise.'],
    ],
    chart: { title: 'Downstream cancer class, raw against denoised', min: .8, max: 1, series: ['Raw', 'Denoised'], rows: [['Precision', .86, .96], ['Specificity', .94, .98]] },
  },
  {
    id: 'onco', floor: 3, slug: 'oncospectrix-microscope', name: 'OncoSpectrix microscope', color: '#4f8cff', status: 'Ongoing',
    title: 'Label-Free Autofluorescence Microscope and Cell-Segmentation Pipeline (OncoSpectrix)',
    hook: 'A confocal lab shrunk into a portable LED microscope with its own AI on board.',
    problem: '60–80% of oral cancers in India are diagnosed at Stage III or IV. Clinics need a portable, low-cost, label-free system that works without laboratory infrastructure or a cloud connection.',
    approach: 'LED autofluorescence imaging, brightfield segmentation with watershed methods, FASCANet denoising, CAFNet-Hybrid classification and risk scoring, all running on a Raspberry Pi 5.',
    hardware: 'Raspberry Pi 5, 405/488/638 nm LED excitation with programmable drivers, camera module and a custom optics enclosure.',
    results: 'Working prototype: three-channel imaging, automated segmentation, on-edge denoising (PSNR 37.15 dB, SSIM 0.84) and classification (macro F1 0.879, AUC 0.948), with no cloud dependency.',
    key: 'Takes the benchtop confocal pipeline to an affordable device that can sit at the point of care.',
    stats: [['3', 'LED channels'], ['Pi 5', 'Runs on the edge'], ['0', 'Cloud calls'], ['37.15 dB', 'On-edge PSNR']],
    media: [
      ['ms-full', 'Microscope prototype: full system view with LED illumination.'], ['ms-close', 'Close-up of the optical assembly and LED module.'],
      ['ms-parts', 'Prototype and component assembly montage.'], ['ms-samples', 'Sample collection, preparation and multispectral acquisition.'],
      ['pi-blue', 'Blue channel (405 nm) capture on the Raspberry Pi.'], ['pi-green', 'Green channel (488 nm) capture on the Raspberry Pi.'], ['pi-red', 'Red channel (638 nm) capture on the Raspberry Pi.'],
      ['pi-common', 'One region of interest shared by all spectral channels.'], ['pi-live', 'Live ROI capture of single cells.'], ['pi-bright', 'Brightfield imaging used as the segmentation reference.'],
      ['pi-seg', 'On-edge watershed segmentation.'], ['pi-denoise', 'On-edge FASCANet denoising.'], ['pi-denoise2', 'Denoising with the full local inference pipeline.'], ['pi-settings', 'Acquisition settings: exposure, gain, LED intensity, channel.'],
      ['pi-normal', 'Screening output for a normal cell.'], ['pi-smoker', 'Screening output for a smoker cell.'], ['pi-cancer', 'Screening output for a cancer cell.'],
      ['ms-common', 'Brightfield acquisition with a common region of interest.'], ['ms-channels', 'Multichannel fluorescence, regions of interest and composite.'],
      ['ms-blue', 'Blue-channel image acquisition software.'], ['ms-red', 'Red-channel image acquisition software.'],
      ['oral-greensoft', 'Green-channel imaging software.'], ['oral-segsoft', 'Cell segmentation software.'],
    ],
    video: ['ms-demo', 'OncoSpectrix prototype demonstration.'],
    chart: { title: 'Cancer probability shown by the device', min: 0, max: 100, unit: '%', series: ['Probability'], rows: [['Normal cell', 3.4], ['Smoker cell', 50.9], ['Cancer cell', 94.7]] },
  },
  {
    id: 'gravity', floor: 4, slug: 'microgravity-platform', name: 'Microgravity platform', color: '#ffb23e', status: 'Filed',
    title: 'Automated Multi-Modal Microgravity-on-a-Chip Simulation Platform',
    hook: 'A two-axis gimbal that averages gravity away, so cells on Earth can behave as if they were in space.',
    problem: 'Clinostats and Random Positioning Machines usually run in one mode, lack wireless control, and cannot hold modern microfluidic or lab-on-chip formats.',
    approach: 'A wirelessly controlled dual-axis gimbal with a novel hybrid clinostat–RPM mode, automated planetary gravity profiles, and a universal holder for T25 flasks, well plates, microfluidic devices and lab-on-chip carriers.',
    hardware: 'Dual NEMA 14 steppers, TMC2209 UART silent drivers, Raspberry Pi 3 with camera module, Wi-Fi mobile app.',
    results: 'Four modes: 2D clinostat, 3D clinostat, RPM and hybrid. Profiles for Earth (1 g), Moon (0.166 g), Mars (0.376 g) and space (~0 g), with the time-averaged gravity vector computed live.',
    key: 'The “Microgravity-on-Chip” idea: miniaturising experiments to chip scale, with live video telemetry and remote control.',
    stats: [['4', 'Motion modes'], ['0.166 g', 'Moon profile'], ['0.376 g', 'Mars profile'], ['~0 g', 'Space profile']],
    media: [['mg-cad', 'CAD rendering of the dual-axis microgravity simulation platform.']],
    video: ['mg-hybrid', 'Hybrid clinostat–RPM mode demonstration.'], videos: ['mg-hybrid', 'mg-live', 'mg-cad-motion'],
    chart: { title: 'Gravity profiles', unit: ' g', min: 0, max: 1, series: ['g'], rows: [['Earth', 1], ['Mars', .376], ['Moon', .166], ['Space', 0]] },
  },
  {
    id: 'coal', floor: 5, slug: 'coal-volume-estimation', name: 'Coal volume estimation', color: '#ff8a3c', status: 'Completed',
    title: 'Coal Volume Estimation System: ROS 2 Camera-LiDAR Sensor-Fusion Package',
    hook: 'A camera finds the coal, a LiDAR measures its height, and the belt gets weighed without a scale.',
    problem: 'Real-time volume and mass flow on conveyor belts matters for process control, but the choices are manual measurement or expensive commercial systems.',
    approach: 'Eight ROS 2 Jazzy nodes fuse YOLO-segmented camera masks with a downward RPLIDAR depth profile, in real time on a Raspberry Pi 4.',
    hardware: 'Raspberry Pi 4, PiCamera2, RPLIDAR 2D scanner, industrial conveyor.',
    results: 'Live cross-section (0.011–0.012 m²), volume flow (~0.017 m³/s), mass flow (~14.8 kg/s, ~53 tonnes per hour) at 1.5 m/s belt speed and 850 kg/m³ density, with a confidence value on every scan.',
    key: 'An open-source sensor-fusion package for bulk material measurement on the edge.',
    stats: [['8', 'ROS 2 nodes'], ['~53 t/h', 'Mass flow'], ['1.5 m/s', 'Belt speed'], ['850 kg/m³', 'Density']],
    media: [['coal-site', 'The conveyor test site with camera and RPLIDAR.'], ['coal-scan', 'Scan map: coal occupancy with LiDAR depth profile.'], ['coal-session', 'A recorded conveyor session: volume passed and throughput.']],
    chart: { title: 'Recorded session, tonnes per hour', live: 'coal' },
  },
  {
    id: 'ecg', floor: 6, slug: 'ecg-cannabis-detection', name: 'ECG and machine learning', color: '#c07bff', status: 'Completed',
    title: 'Cannabis-Consumption Detection via ECG Morphological Features and Machine Learning',
    hook: 'The shape of a heartbeat holds clues. Nine classifiers were asked to find them.',
    problem: 'Detecting cannabis consumption relies on blood or urine tests, which are invasive, slow and have a limited detection window.',
    approach: 'A MATLAB pipeline with bandpass and notch filtering, db4 wavelet baseline removal, Pan-Tompkins QRS detection and morphological features, then nine classifiers on 200 subjects.',
    hardware: 'Clinical ECG recordings from 200 subjects (100 normal, 100 cannabis-consuming), MATLAB.',
    results: 'Gradient Boosting reached 92% accuracy with AUC 0.98. XGBoost and Random Forest reached 90%, RNN (LSTM) 87%. Group differences were significant (p < 0.001) for R-wave amplitude, RR interval, QRS duration, and P and T amplitudes.',
    key: 'Statistically validated group separation and a nine-classifier benchmark for non-invasive screening through cardiac electrophysiology.',
    stats: [['92%', 'Best accuracy'], ['0.98', 'AUC'], ['200', 'Subjects'], ['9', 'Classifiers']],
    media: [['ecg-waves', 'ECG recording with P, QRS and T waves marked.'], ['ecg-baseline', 'Original and baseline-corrected ECG signals.'], ['ecg-accuracy', 'Mean accuracy across classifiers.'], ['ecg-features', 'Scatterplot matrix of extracted ECG features.']],
    chart: { title: 'Accuracy by classifier', unit: '%', min: 70, max: 100, series: ['Accuracy'], rows: [['Gradient Boosting', 92], ['XGBoost', 90], ['Random Forest', 90], ['RNN (LSTM)', 87]] },
  },
];
export const byId = Object.fromEntries(PROJECTS.map(p => [p.id, p]));

export const VIDEOS = [
  ['ms-demo', 'OncoSpectrix prototype', 'The portable autofluorescence microscope lighting up, channel by channel.', 'onco'],
  ['mg-hybrid', 'Hybrid clinostat–RPM mode', 'The built platform turning a sample through both axes.', 'gravity'],
  ['mg-live', 'Live telemetry run', 'The platform running inside a laminar flow cabinet.', 'gravity'],
  ['mg-cad-motion', 'Motion study', 'The CAD assembly moving in 3D clinostat mode.', 'gravity'],
];

export const TIMELINE = [
  ['2018', 'B.Tech Biomedical Engineering', 'Started at NIT Rourkela, Department of Biotechnology and Medical Engineering.', 'education'],
  ['2022', 'B.Tech thesis: ECG and machine learning', 'Told cannabis consumers from non-consumers using ECG morphology. Supervisor: Dr. J. Sivaraman.', 'research'],
  ['2022', 'B.Tech graduation', 'Graduated from NIT Rourkela with CGPA 8.55/10.', 'education'],
  ['2024', 'M.Tech Biomedical Engineering', 'Joined the Centre for Healthcare Science and Technology, IIEST Shibpur. Supervisor: Dr. Ananya Barui.', 'education'],
  ['2025', 'Microgravity platform', 'Designed and built the dual-axis microgravity-on-a-chip simulator with a mobile app.', 'project'],
  ['2025', 'Patent work: microgravity platform', 'Application through IIEST Shibpur, with a PIC novelty search report. Inventors: A. Sarkar, S. R. V. Vardhan, Dr. A. Barui.', 'patent'],
  ['2025', 'OncoSpectrix hardware prototype', 'Built a portable LED autofluorescence microscope on a Raspberry Pi 5.', 'project'],
  ['2025', 'FASCANet', 'Denoising without clean references: PSNR 38.79 ± 2.30 dB.', 'research'],
  ['2025', 'Synthetic cells with StyleGAN2-ADA', 'Generated 2,000 images, kept the best 215 after automated quality control.', 'research'],
  ['2026', 'AFiS-Net classifier', 'ConvNeXt V2 and SwinV2 working together. Macro F1 0.879, AUC 0.948.', 'research'],
  ['2026', 'FASCANet manuscript', 'Submitted to IEEE Journal of Biomedical and Health Informatics. Under review.', 'publication'],
  ['2026', 'Synthetic augmentation manuscript', 'Submitted to Computers in Biology and Medicine. Under review.', 'publication'],
  ['2026', 'Patent work: AFI device and AI screening', 'With IIEST Shibpur and AI4ICPS I-Hub Foundation (IIT Kharagpur).', 'patent'],
  ['2026', 'OncoSpectrix startup incubated', 'Incubated at TCGTBI, IIEST Shibpur. Multiple BIRAC grant proposals authored.', 'startup'],
  ['2026', 'M.Tech and University Gold Medal', 'Graduated from IIEST Shibpur with CGPA 9.93/10.', 'award'],
];
export const TL_COLORS = { education: '#4f8cff', research: '#38e1a4', project: '#ffb23e', patent: '#c07bff', publication: '#7fe3ff', startup: '#ff5a5f', award: '#ffd35a' };

export const ARCHIVE = [
  { kind: 'Paper', title: 'Synthetic Augmentation for Label-free Digital Cytology of Oral Cancer Screening', by: 'S. R. V. Vardhan, Sk Sher Md, M. Pal, A. Barui', where: 'Computers in Biology and Medicine (Elsevier), 2026. Under review.', text: 'A class-conditional StyleGAN2-ADA generator with a texture-preserving loss cut KID by 20.45–25.74% and FID by 8.70–9.60%. An automated quality-control pipeline screened 2,000 synthetic images down to 215. AFiS-Net then reached macro F1 0.879 and AUC 0.948 under leakage-safe, ROI-grouped cross-validation.', img: 'oral-workflow', url: '/publications' },
  { kind: 'Paper', title: 'FASCANet: Frequency-Aware Spatial Cross-Attention Denoising for Label-Free Oral Cancer Screening from Autofluorescent Images', by: 'S. R. V. Vardhan, Sk Sher Md, M. Pal, A. Barui', where: 'IEEE Journal of Biomedical and Health Informatics, 2026. Under review.', text: 'A Noisier2Noise-trained db2 wavelet network with dual residual branches and Spatial Cross-Attention. It outperformed BM3D, Noise2Void, Noise2Same, Self2Self, Neighbor2Neighbor, DIP and a SwinConv hybrid baseline.', img: 'oral-model', url: '/publications' },
  { kind: 'Patent work', title: 'Automated Multi-Modal Microgravity-on-a-Chip Simulation Platform', by: 'A. Sarkar, S. R. V. Vardhan, Dr. A. Barui', where: 'Applicant: IIEST Shibpur. Status on the portfolio: search report.', text: 'Hybrid clinostat–RPM mode, the Microgravity-on-Chip concept, IoT wireless control with real-time telemetry, and a universal sample holding module.', img: 'mg-cad', url: '/patents' },
  { kind: 'Patent work', title: 'Label-free Autofluorescence Imaging Device and AI-based Screening Method for Oral Cancer', by: 'S. R. V. Vardhan, Sk Sher Md, M. Pal, A. Barui', where: 'IIEST Shibpur, with AI4ICPS I-Hub Foundation (IIT Kharagpur) as co-IP party. Status on the portfolio: search report.', text: 'Autofluorescence hardware with on-edge AI that runs the full denoising-to-classification pipeline on a Raspberry Pi 5.', img: 'ms-parts', url: '/patents' },
  { kind: 'M.Tech thesis', title: 'A Non-Invasive AI-Based Framework for Early Oral Cancer Detection Using Autofluorescence Imaging', by: 'Supervisor: Dr. Ananya Barui', where: 'Centre for Healthcare Science and Technology, IIEST Shibpur, 2024 to 2026', text: '608 development images and 43 independent screening images. Six contributions, from the denoiser and the synthetic-image quality gate to the OncoSpectrix microscope and Grad-CAM++ maps that point to nuclear and perinuclear regions.', img: 'oral-progression', url: '/thesis' },
  { kind: 'B.Tech thesis', title: 'Differentiating Cannabis-Consuming Population from Non-Consumers using ECG Morphological Features through Machine Learning Models', by: 'Supervisor: Dr. J. Sivaraman', where: 'Department of Biotechnology and Medical Engineering, NIT Rourkela', text: '200 subjects, a full MATLAB signal pipeline and nine classifiers. Gradient Boosting led with 92% accuracy; 6-fold cross-validation gave 89%.', img: 'ecg-waves', url: '/thesis' },
  { kind: 'Research note', title: 'Understanding Autofluorescence Imaging for Cancer Screening', by: 'Research notes', where: 'On the portfolio blog', text: 'NAD(P)H and FAD take part in cellular respiration and glow measurably. That glow shifts before the cell looks abnormal, which is what makes it useful for screening.', img: 'ms-samples', url: '/blog' },
  { kind: 'Research note', title: 'Frequency-Aware Denoising: Why Wavelets Matter for Medical Imaging', by: 'Research notes', where: 'On the portfolio blog', text: 'Noise and signal live in different frequency bands. Splitting them first means each can be corrected without destroying the texture that carries the diagnosis.', img: 'oral-noise', url: '/blog' },
  { kind: 'Research note', title: 'Building a Portable Autofluorescence Microscope on Raspberry Pi', by: 'Research notes', where: 'On the portfolio blog', text: 'Moving from a Leica confocal to an LED microscope meant rethinking illumination, detection, segmentation and inference, one stage at a time.', img: 'ms-close', url: '/blog' },
];

export const SHOPS = [
  { id: 'lens', name: 'Photon & Lens', group: 'Imaging and instrumentation', color: '#4f8cff', imgs: ['ms-close', 'oral-raw', 'ms-samples'],
    items: [['Confocal microscopy', 'Leica STELLARIS 5', 'oral'], ['Multispectral imaging', 'Three excitation channels', 'oral'], ['Autofluorescence imaging', 'No dyes, no labels', 'onco'], ['LED-based microscopy', 'Replaces the lasers', 'onco'], ['Microgravity simulation', 'Two-axis gimbal', 'gravity']] },
  { id: 'neural', name: 'The Neural Foundry', group: 'AI and computational methods', color: '#38e1a4', imgs: ['oral-model', 'ms-synthetic', 'oral-workflow'],
    items: [['Deep learning', 'PyTorch', 'fascanet'], ['Computer vision', 'OpenCV', 'onco'], ['Wavelet analysis', 'db2 and db4', 'fascanet'], ['GANs', 'StyleGAN2-ADA', 'oral'], ['Transformers', 'SwinV2', 'oral'], ['Transfer learning', 'Small medical datasets', 'oral']] },
  { id: 'servo', name: 'Servo Works', group: 'Hardware and prototyping', color: '#ffb23e', imgs: ['mg-cad', 'ms-parts', 'coal-site'],
    items: [['Raspberry Pi 3, 4 and 5', 'The brain in every device', 'onco'], ['Stepper motor control', 'TMC2209 drivers', 'gravity'], ['IoT systems', 'Wireless app control', 'gravity'], ['Sensor integration', 'Camera and LiDAR', 'coal'], ['LED optics design', 'Multi-wavelength excitation', 'onco']] },
  { id: 'syntax', name: 'Syntax Noodle Bar', group: 'Software', color: '#ff5a5f', imgs: ['pi-seg', 'coal-scan', 'pi-denoise'],
    items: [['Python', 'The house broth', 'oral'], ['MATLAB', 'Signal pipelines', 'ecg'], ['PyTorch', 'Networks, simmered', 'fascanet'], ['ROS 2 Jazzy', 'Eight nodes, one bowl', 'coal'], ['Git', 'Every version kept', 'coal'], ['LaTeX', 'Plated for review', 'fascanet']] },
  { id: 'method', name: 'The Method Room', group: 'Research methods', color: '#c07bff', imgs: ['ecg-features', 'oral-redox', 'ms-litdl'],
    items: [['Experimental design', 'Three study groups', 'oral'], ['Image acquisition', 'Constant settings, no saturation', 'oral'], ['Signal processing', 'Filtering and wavelets', 'ecg'], ['Statistical analysis', 'Mann-Whitney U testing', 'ecg'], ['Literature review', 'What came before', 'oral']] },
  { id: 'arcade', name: 'Open Source Arcade', group: 'Public code on GitHub', color: '#7fe3ff', arcade: true,
    items: [['VisionForge', 'Detect, count and export activity from a camera. Frames stay on your device.', 'visionforge'], ['BenefitBridge', 'Government schemes, services, jobs and helplines in one free app.', 'BenefitBridge'], ['BioCircuit', 'A community for biomedical engineering research.', 'biocircuit'], ['ClinNote AI', 'Ambient clinical documentation aid for Android. Not a medical device.', 'clinnote-ai'], ['repoheat', 'Finds the files that cause most of your bugs.', 'repoheat'], ['SOMM', 'Sound of My Mind: a social app for audiophiles.', 'somm']] },
];

// People you can talk to. `topics` are the questions the visitor may ask.
export const NPCS = {
  guide: { name: 'Mira', role: 'City guide', hello: 'Welcome to jacdenCITY! Every street here is built from the research of Raja Viveka Vardhan Siluveru. The path behind me is a timeline, and it leads straight to the tower.', topics: [
    ['Who is Viveka?', 'A biomedical engineer at IIEST Shibpur who builds the whole chain: the instrument, the algorithm that reads it, and the screening result at the end. M.Tech gold medallist, CGPA 9.93 out of 10.'],
    ['Where should I start?', 'Short on time? Take the drone tour from the menu. Otherwise walk the timeline to the plaza, then ride the lift in SRV Tower: one project on every floor.', { act: 'tour', label: 'Start the drone tour' }],
    ['What else is here?', 'West of the plaza is the science fair with working models. East is the bazaar, where each shop sells one kind of skill. The cinema plays lab footage, and the Gravity Garden lets you jump like you are on the Moon.', { act: 'map', label: 'Open the map' }],
    ['What are the glowing motes?', 'Photons! There are three kinds, like the light cells give off: blue NAD(P)H, green FAD and red lipofuscin. Find all 24 and your hoverboard gets a surprise.']] },
  medal: { name: 'Officer Dev', role: 'Plaza warden', hello: 'Mind the hologram, it is only light. That cell is drawn in the three colours Viveka’s microscope sees.', topics: [
    ['Why three colours?', 'Each LED colour wakes up a different natural molecule. Blue comes from NAD(P)H, green from FAD, red from lipofuscin-like pigments. The balance shifts when a cell turns malignant.'],
    ['Can I see the city that way?', 'Press V, or tap the eye button. That is autofluorescence vision. Noisy, isn’t it? Press again to clean it up. That is the problem FASCANet solves.', { act: 'vision', label: 'Switch on AFI vision' }]] },
  lobby: { name: 'Anika', role: 'Reception, SRV Tower', hello: 'Good evening, and welcome to SRV Tower. Six projects, six floors, and an observatory at the very top. The lift is to your right.', topics: [
    ['Which floor is most important?', 'Floor 1 is the big picture: a complete oral cancer screening pipeline. Floors 2 and 3 are its two halves, the denoiser and the portable microscope.', { act: 'lift', label: 'Call the lift' }],
    ['What drives this research?', 'Accessible, non-invasive diagnosis. Viveka cares most about places where a biopsy is impractical, so the tools have to be cheap, portable and able to work offline.'],
    ['Is there a way to collaborate?', 'Yes. Viveka is open to collaborations in biomedical imaging, optical diagnostics and AI for medicine. The Signal Tower outside can send a message.', { act: 'contact', label: 'Open contact' }]] },
  f_oral: { name: 'Dr. Lena', role: 'Floor 1 guide', hello: 'This floor follows one cheek swab from the clinic to a risk score. No dye, no scalpel.', topics: [
    ['How does it work?', 'Cells are imaged in three colours, denoised, and compared by a two-part network. ConvNeXt V2 looks at fine texture, SwinV2 looks at the whole cell, and cross-attention joins them.'],
    ['How good is it?', 'AUC 0.948 and macro F1 0.879, tested with grouped cross-validation so near-identical crops never leak between training and testing.'],
    ['Does it replace a biopsy?', 'No, and the work says so plainly. It is a triage tool. It helps decide who needs a biopsy first.']] },
  f_fascanet: { name: 'Kabir', role: 'Floor 2 guide', hello: 'Hear that hiss? It is what a cell image sounds like before cleaning. Try the wavelet bench in the middle.', topics: [
    ['Why wavelets?', 'Noise and signal sit in different frequency bands. Split them first and you can clean the noise without wiping out the texture that matters.'],
    ['What is special about training it?', 'It never sees a clean image. Noisier2Noise adds extra noise on top and learns to undo it, because nobody can capture a perfectly clean autofluorescence photo in a clinic.']] },
  f_onco: { name: 'Sara', role: 'Floor 3 guide', hello: 'This is OncoSpectrix. It does on a Raspberry Pi 5 what used to need a confocal microscope and a server.', topics: [
    ['What happens on the device?', 'Capture in three LED colours, segment the cells, denoise, classify, score the risk. All of it local. No internet needed.'],
    ['Is it a company?', 'The startup is incubated at TCGTBI, IIEST Shibpur, and is working through clinical approvals.']] },
  f_gravity: { name: 'Zoya', role: 'Floor 4 guide', hello: 'Careful, the console in the middle really does change gravity in here.', topics: [
    ['How do you fake zero gravity?', 'You keep turning the sample so gravity never pulls one way for long. Averaged over time, the pull cancels out.'],
    ['What goes inside?', 'Cell culture flasks, well plates, and microfluidic chips. The holder takes them all.']] },
  f_coal: { name: 'Arjun', role: 'Floor 5 guide', hello: 'Belt’s live. Those numbers on the wall are replayed from a real recorded session.', topics: [
    ['Why a camera and a LiDAR?', 'The camera knows what is coal. The LiDAR knows how high it is piled. Neither can weigh a belt alone.'],
    ['What does it run on?', 'A Raspberry Pi 4 with eight ROS 2 nodes passing messages.']] },
  f_ecg: { name: 'Ishaan', role: 'Floor 6 guide', hello: 'Where it all began: Viveka’s undergraduate thesis at NIT Rourkela.', topics: [
    ['What was measured?', 'The shape of each heartbeat: the gap between beats, the width and height of the QRS spike, and the P and T waves around it.'],
    ['Which model won?', 'Gradient Boosting, with 92% accuracy and an AUC of 0.98 across 200 people.']] },
  fair: { name: 'Professor Bose', role: 'Science fair host', hello: 'Welcome to the science fair! Every booth has a working model. The microscope and the gimbal are Viveka’s actual devices.', topics: [
    ['What should I try?', 'Step up to any booth and press the interact key. Switch the microscope’s light, spin up the gimbal, or feed coal to the scanner.'],
    ['Who is the glowing figure?', 'An anatomical hologram from the portfolio’s home page. Skeleton and nerves come from the open Z-Anatomy atlas.']] },
  lens: { name: 'Iris', role: 'Photon & Lens', hello: 'Looking for light? You came to the right shop. Everything on my shelves is a way of seeing.' },
  neural: { name: 'Tara', role: 'The Neural Foundry', hello: 'Fresh networks, forged daily. The transformers are at the back, mind your fingers.' },
  servo: { name: 'Bolt', role: 'Servo Works', hello: 'If it turns, blinks or beeps, Viveka probably wired it up. Have a look at the steppers.' },
  syntax: { name: 'Chef Rumi', role: 'Syntax Noodle Bar', hello: 'Sit, sit! Today’s special is Python broth with a side of ROS 2.' },
  method: { name: 'Noor', role: 'The Method Room', hello: 'Quiet, please. Good results start with a good question, and the questions are kept in here.' },
  arcade: { name: 'Pixel', role: 'Open Source Arcade', hello: 'All the machines are free to play. They’re Viveka’s public repositories.' },
  chai: { name: 'Bapi da', role: 'Chai stall', hello: 'Chai? This whole city runs on it. You see the bridge past the river? That is for Howrah, the real one stands near Viveka’s lab.', topics: [
    ['Tell me something about the city', 'The hover-autos never stop, the drones draw a new picture every half minute, and if you stand on the observatory at dusk you can see all of it.'],
    ['Any secrets?', 'Three photons hide where only a Moon jump can reach. You did not hear it from me.']] },
  archive: { name: 'Leela', role: 'Archivist', hello: 'Papers, patents, theses and notes. Nine records so far, and room on the shelves for more.', topics: [
    ['What is under review?', 'Two manuscripts. FASCANet is with IEEE JBHI, and the synthetic augmentation paper is with Computers in Biology and Medicine.'],
    ['And the patents?', 'Two inventions: the microgravity platform, and the autofluorescence device with its AI screening method.']] },
  cinema: { name: 'Reel', role: 'Projectionist', hello: 'Four films tonight, all shot in the lab. Pick one from the console and I’ll roll it.' },
  gravity: { name: 'Nova', role: 'Gravity Garden keeper', hello: 'Pick a world on the console, then jump. The numbers are the same profiles Viveka’s platform simulates.' },
  signal: { name: 'Echo', role: 'Signal operator', hello: 'This dish points at one researcher. Got a project, a lab, or an idea? Send it.', topics: [
    ['What collaborations fit?', 'Biomedical imaging, optical diagnostics and AI-driven medical applications.', { act: 'contact', label: 'Send a signal' }]] },
};

export const DISTRICTS = [
  { id: 'timeline', name: 'Timeline Boulevard', sub: '2018 to 2026, one step at a time', at: [0, 72], label: [0, 98], spawn: [0, 104, Math.PI], r: 34 },
  { id: 'plaza', name: 'Cell Plaza', sub: 'The three colours of a living cell', at: [0, 0], spawn: [0, 24, Math.PI], r: 29 },
  { id: 'tower', name: 'SRV Tower', sub: 'Six projects, six floors', at: [0, -52], spawn: [0, -32, Math.PI], r: 18 },
  { id: 'fair', name: 'Science Hall', sub: 'The science fair, with working models', at: [-68, -4], spawn: [-37, -4, -Math.PI / 2], r: 27 },
  { id: 'bazaar', name: 'Skill Bazaar', sub: 'Every shop sells one kind of know-how', at: [62, -2], spawn: [33, -2, Math.PI / 2], r: 30 },
  { id: 'archive', name: 'The Archive', sub: 'Papers, patents, theses and notes', at: [-50, 62], spawn: [-26, 62, -Math.PI / 2], r: 20 },
  { id: 'cinema', name: 'Lumen Cinema', sub: 'Films from the lab', at: [54, 62], spawn: [30, 62, Math.PI / 2], r: 25 },
  { id: 'gravity', name: 'Gravity Garden', sub: 'Jump on the Moon, Mars or nothing at all', at: [-62, -72], spawn: [-40, -60, -Math.PI * .7], r: 25 },
  { id: 'signal', name: 'Signal Tower', sub: 'Get in touch', at: [62, -68], spawn: [44, -56, Math.PI * .7], r: 20 },
];
export const STAMPS = [['timeline', 'Timeline Boulevard'], ['oral', 'Floor 1: Oral cancer'], ['fascanet', 'Floor 2: FASCANet'], ['onco', 'Floor 3: OncoSpectrix'], ['gravity4', 'Floor 4: Microgravity'], ['coal', 'Floor 5: Coal volume'], ['ecg', 'Floor 6: ECG'], ['deck', 'Observatory'], ['fair', 'Science Hall'], ['bazaar', 'Skill Bazaar'], ['archive', 'The Archive'], ['cinema', 'Lumen Cinema'], ['garden', 'Gravity Garden'], ['signal', 'Signal Tower']];
export const PHOTONS = [['NAD(P)H', '#4f8cff'], ['FAD', '#38e1a4'], ['Lipofuscin', '#ff5a5f']];

// Idempotent import for Hardware Project domains: Embedded, IoT, Raspberry Pi, Power Electronics, Power System.
// - Preserves every supplied title, including duplicate titles (separate records with unique codes)
// - Normalizes project codes sequentially per domain; keeps original supplied code in source_code
// - Detects duplicate/malformed original codes and exact duplicate titles; reports them
// - Generates project-specific editable content (no fabricated IEEE/base-paper claims)
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const { formatProjectCode, ensureCounter } = require('../lib/project-code');

const dryRun = process.argv.includes('--dry-run');

function clean(s){ return String(s||'').replace(/\s+/g,' ').trim(); }
function normTitle(s){ return clean(s).toLowerCase(); }
function slugify(v){ return String(v||'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,''); }
function hasAny(t,words){ const l=t.toLowerCase(); return words.some(w=>l.includes(w)); }

function parseLines(text, defaultPrefix){
  return text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map((line, idx)=>{
    const m = line.match(/^([A-Za-z]{1,5}\s*\d+[A-Za-z]?)\s*[-–:.)]\s*(.+)$/);
    if (m) return { originalCode: clean(m[1]).toUpperCase().replace(/\s+/g,''), title: clean(m[2]), line: idx+1 };
    const m2 = line.match(/^([A-Za-z]{1,5}\s*\d+[A-Za-z]?)\s+(.+)$/);
    if (m2) return { originalCode: clean(m2[1]).toUpperCase().replace(/\s+/g,''), title: clean(m2[2]), line: idx+1 };
    return { originalCode: `${defaultPrefix}??`, title: clean(line), line: idx+1, malformed: true };
  });
}

const DOMAINS = [
  { slug:'embedded', departmentSlug:'embedded-projects', prefix:'EM', label:'Embedded Projects', categorySlug:'hardware-projects',
    raw: `EM01 Internet of Things Mobile – Air Pollution Monitoring System (IoTMob-air)
EM02 GSM Based Low-cost Gas Leakage, Explosion and Fire Alert System with Advanced Security
EM03 Waste Water Management for Smart Cities
EM04 Design and Implementation of an Interactive Road Safety System for Young Bikers
EM05 Vehicle Accident Prevent cum Location Monitoring System
EM06 IoT-Based Interactive Dual Mode Smart Home Automation
EM07 A Novel Parking Management System, for Smart Cities, to save Fuel, Time, and Money
EM08 Development of Voice Control and Home Security
EM09 Towards A Novel Approach for Designing Smart Classrooms
EM10 Animal Monitoring Based on IoT Technologies
EM11 Monitoring of Mining Workers At High Altitude
EM12 Smart School Bus: Ensuring Safety On The Road For School Children
EM13 An in-pipe leak detection robot with a neural-network based leak verification system
EM14 A Face Recognition Method in the Internet of Things for Security Applications in Smart Homes and Cities
EM15 OB CITY – Definition of a Family-Based Intervention for Childhood Obesity Supported by Information and Communication Technologies
EM16 Automated Medical Waste Segregation Machine
EM17 Railroad Track Condition Monitoring Using Inertial Sensors and Digital Signal Processing: A Review
EM18 Planning and Navigation of Climbing Robots in Low-Gravity Environments
EM19 Diagnostic Measurement Practices for Instrument Transformers
EM20 Design Of A Monitoring System For Waste Management Using IoT
EM21 Multi Purpose Security System in Automobile Industry
EM22 An Intelligent Dress Uniform Identification System
EM23 A Two-Stage Data-Driven Approach for Image-Based Wind Turbine Blade Crack Inspections
EM24 IoT application for real-time monitoring of Solar Home Systems based 3G connectivity
EM25 Vehicle Breaking Support System
EM26 Distributed Inference Condition Monitoring System for Rural Infrastructure in the Developing World
EM27 Automatic Detection of Wind Turbine Blade Surface Cracks Based on UAV-taken Images
EM28 ECG-Based Secure Health Care Monitoring System
EM29 A Health Remote Monitoring Application based on Wireless Body Area Network
EM30 Intelligent Medicine Box For Medication Management Using IOT
EM31 Health Monitoring and Tracking System For Soldiers using IOT
EM32 A Smart Home Appliance Control System For Physically Disabled Person
EM33 Design and Implementation of a Bluetooth-Based MCU and GSM for Wetness Detection
EM34 Health Monitoring System for Elderly and Disabled People
EM35 IoT Based Smart Edge for Global Health: Remote Monitoring with Severity Detection and Alerts Transmission
EM36 IoT-Fog based Healthcare Framework to Identify and Control Hypertension Attack
EM37 Non-invasive Flexible and Stretchable Wearable Sensors with Nano-based Enhancement for Chronic Disease Care
EM38 Vital Sign Measurement in Telemedicine Rehabilitation Based on Intelligent Wearable Medical Devices
EM39 Cattle Health Monitoring System Using Wireless Sensor Network
EM40 Health-monitoring of pregnant women Design requirements, and proposed reference architecture
EM41 A New Design Approach for Gesture Controlled Smart Wheelchair Utilizing Microcontroller
EM42 Adjustment of Bed for a Patient Through Gesture Recognition
EM43 An Intelligent Mobile Agents System for Sudden Infant Death Syndrome Monitoring
EM44 Wearable Heart Rate Sensor Systems for Wireless Canine Health Monitoring
EM45 A Wireless Continuous Patient Monitoring System for Dengue
EM46 On Access Control in Cabin-Based Transport Systems
EM47 Arduino Based Smart Fingerprint Authentication System
EM48 End to End IoT Based Hazard Monitoring System
EM49 Monitoring Effect of Air Pollution on Agriculture using WSNs
EM50 Bluetooth GPS Application Based On Latitude And Longitude For Child Tracking Model
EM51 A Wireless Health Monitoring System Using Mobile Phone Accessories
EM52 Monitoring physiological variables of mining workers at high altitude
EM53 Novel Approach to Non-Invasive Blood Glucose Monitoring based on Transmittance and Refraction of Visible Laser Light
EM54 Private and Secured Medical Data Transmission and Analysis for Wireless Sensing Healthcare System
EM55 SelfPowered ZigBee Wireless Sensor Nodes for Railway Condition Monitoring
EM56 A Wireless Sensor Monitoring Node Based on Automatic Tracking Solarpowered Panel for Paddy Field Environment
EM57 Towards an Energy-Efficient Anomaly-Based Intrusion Detection Engine for Embedded System
EM58 Anti-theft protection of vehicle by GSM & GPS with fingerprint verification
EM59 Embedded Control System for Smart Walking Assistance Device
EM60 Direct and indirect sensing two axis solar tracking system
EM61 A smart meter design and implementation using ZigBee based Wireless Sensor Network in Smart Grid
EM62 Child Safety Wearable Device
EM63 Vehicle Information Communication Safety Combined with Mobile RFID System
EM64 Low Cost Assistive Outdoor Navigation System for Blind People
EM65 A Two-level Traffic Light Control Strategy for Preventing Incident-Based Urban Traffic Congestion
EM66 Real-Time Signal Quality-Aware ECG Telemetry System for IoT Based Care Monitoring
EM67 Real-time Traffic Light Recognition Based on Smart Phone Platforms
EM68 RFID-Based Attendance Management System
EM69 Towards Intelligent Arabic Text-to-Speech Application for Disabled People
EM70 Design and Implementation of a Fingerprint Based Lock System for Shared Access
EM71 Low-Cost, Real-Time Obstacle Avoidance for Mobile Robots
EM72 The Design of hand gesture robot software based on wireless technology
EM73 Design and Implementation of a Wireless Sensor Network for Precision Agriculture Operating in API Mode
EM74 A Community-based IoT Personalized Wireless Healthcare Solution Trial
EM75 Infrared and Visible links for medical Body Sensor Networks
EM76 A System for Detection and Tracking of Human Movements Using RSSI Signals
EM77 Wireless Controlled Smart Digital Energy Meter and theft control using GSM with GUI
EM78 Animal monitoring based on IoT technologies
EM79 Smart-Home Automation using IoT-based Sensing and Monitoring Platform
EM80 IoT Goes Nuclear: Creating a ZigBee Chain Reaction
EM81 Indoor Localization Using Visible Light Communication And Image Processing
EM82 Data Analysis and Information Security of an Internet of Things (IoT) Intelligent Transit System
EM83 EH-HL: Effective Communication Model by Integrated EH-WSN and Hybrid LiFi/WiFi for IoT
EM84 Design of a wireless sensor network based IoT platform for wide area and heterogeneous applications
EM85 WSN Architecture for Smart Irrigation System
EM86 Door Automation System based on Speech Command and PIN using Android Smartphone
EM87 An OFDM Testbed for LiFi Performance Characterization of Photovoltaic Modules
EM88 Indoor Anti-Collision Alarm System Based on Wearable Internet of Things for Smart Healthcare
EM89 IoT based Smart Home Automation System using Sensor Node
EM90 IoT in the Fog: A Roadmap for Data-Centric IoT Development
EM91 An IoT-Enabled Stroke Rehabilitation System Based on Smart Wearable Armband and Machine Learning
EM92 BLE Beacons for Internet of Things Applications: Survey, Challenges and Opportunities
EM93 Continuous Patient Monitoring with a Patient Centric Agent: A Block Architectur
EM94 Internet of Things Enhanced User Experience for Smart Water and Energy Management
EM95 Automatic Gate using Bluetooth technology` },
  { slug:'iot', departmentSlug:'iot-based-projects', domainSlugs:['iot', 'iot-based'], prefix:'IOT', label:'IoT Based Projects', categorySlug:'hardware-projects',
    raw: `IOT01 Convergence of Artificial Intelligence and Internet of Things in Smart Healthcare: A Case Study of Voice Pathology Detection
IOT02 Towards Blockchain for Suitable Efficiency and Data Integrity of IoT Ecosystem Transactions
IOT03 Convergence of Artificial Intelligence and Internet of Things in Smart Healthcare: A Case Study of Voice Pathology Detection
IOT04 Edge computing-based joint client selection and networking scheme for federated learning in vehicular IoT
IOT05 Prediction of Re-Occurrences of Spoofed ACK Packets Sent to Deflate a Target Wireless Sensor Network Node by DDOS
IOT06 iGCACS-IoD: An Improved Certificate-Enabled Generic Access Control Scheme for Internet of Drones Deployment
IOT07 Continuous-Phase Modulation for DFT-Spread Localized OFDM
IOT08 Cooperative Caching Scheme for Machine-to-Machine Information-Centric IoT Networks
IOT09 Multi-Label Data Fusion to Support Agricultural Vulnerability Assessments
IOT10 Link Resource Allocation Strategy Based on Age of Information and Sample Extrusion Awareness in Dynamic Channels
IOT11 B5G-Enabled Distributed Artificial Intelligence on Edges for COVID-19 Pandemic Outbreak Prediction
IOT12 Pandemic Management for Diseases Similar to COVID-19 Using Deep Learning and 5G Communications
IOT13 Pandemic Management for Diseases Similar to COVID-19 Using Deep Learning and 5G Communications
IOT14 Optimization of IoT-Based Artificial Intelligence Assisted Telemedicine Health Analysis System
IOT15 Towards Enhancing Spectrum Sensing: Signal Classification Using Autoencoders
IOT16 Intelligent Behavior-Based Malware Detection System on Cloud Computing Environment
IOT17 Incorporating Artificial Fish Swarm in Ensemble Classification Framework for Recurrence Prediction of Cervical Cancer
IOT18 ML-LGBM: A Machine Learning Model Based on Light Gradient Boosting Machine for the Detection of Version Number Attacks in RPL-Based Networks
IOT19 Provable Privacy Preserving Authentication Solution for Internet of Things Environment
IOT20 Optimized Energy-Efficient Path Planning Strategy in WSN With Multiple Mobile Sinks
IOT21 Comparing Wi-Fi 6 and 5G Downlink Performance for Industrial IoT
IOT22 Gsm based fire alert
IOT23 ICT Enabled TVET Education: A Systematic Literature Review
IOT24 On Performance of PBFT Blockchain Consensus Algorithm for IoT-Applications With Constrained Devices
IOT25 Improvement of β-Ga2O3 MIS-SBD Interface Using Al-Reacted Interfacial Layer
IOT26 A Lightweight PUF-Based Authentication Protocol Using Secret Pattern Recognition for Constrained IoT Devices
IOT27 Gsm based fire alert
IOT28 No parking alert
IOT29 Iot based home automation
IOT30 Voting machine
IOT31 Smart agri iot monitoring
IOT32 Smart wireless fire extinguisher
IOT33 Womens safety iot gsm gps
IOT34 Smart medibox
IOT35 Smart dustbin
IOT036 Smart agri monitoring
IOT037 Solar panel temperature monitoring
IOT38 Gps display and alert system
IOT39 Solar dehydrator
IOT040 Railway based accident prevention
IOT41 Vehicle accident information
IOT42 Womens safety iot gsm gps
IOT43 Womens safety gsm gps
IOT44 Smart shopping trolley
IOT45 Smart shopping trolley with iot
IOT46 Gsm based prepaid energy meter
IOT47 Ultrasonic blind walking stick
IOT48 Border crossing system
IOT49 Fuel theft detection using arm
IOT50 Zigbee based intelligent vehicle security
IOT51 Finger print based biometric voting
IOT52 Iot based bridge monitoring
IOT53 Home security system
IOT54 Marine iot
IOT55 Street light detet problems and energy savings
IOT56 Smart self cleaning solar panel
IOT57 Smart shopping trolley
IOT58 Integrated iot field talks
IOT59 Forest fire detection
IOT60 Fire safety and water quality
IOT61 Artificial inteligence vision detection
IOT62 Human body monitoring-fitbits
IOT63 Smart bin
IOT64 Raspberry pi based fire detection (2020)
IOT65 Iot based home automation (2020)
IOT066 Smart agricture monitoring (2020)
IOT67 Power mppt inverter (2020)
IOT68 Flexible power analysis (2020)
IOT69 Fingerprint iot (2020)
IOT070 Womens safety iot gps (2020)
IOT71 Womens safety iot gsm (2020)
IOT072 Women safety-smart shoe (2020)
IOT073 Smart city using iot (2020)
IOT074 IOT Based gas leakage detection (2020)
IOT075 LED blinking (2020)
IOT076 anti theft protection of vehicle by gsm & gps with time lock (2020)
IOT077 women safety device (2020)
IOT078 Automatic plant watering system using arduino (2020)
IOT79 Monitoring physiological variable of mining workers (2020)
IOT80 Wireless health monitoring iot (2020)
IOT81 smart scholl bus safety (2020)
IOT082 automatic vehicle theft identification (2020)
IOT083 drowing detection system for swimming pool (2020)
IOT084 ultraonic blind stick (2020)
IOT085 iot based smart city monitoring (2020)
IOT086 vritval fencing (2020)
IOT087 smart home automation system (2020)
IOT88 iot line floower robot (2020)
IOT89 biometric authentication using iot (2020)
IOT90 self egovernance vechile power management using embeded (2020)
IOT91 door bill using gsm (2020)
IOT92 automatic anti collision sysyem automobile using embedded (2020)
IOT93 low cost assistive outdoor navigation system for blind people (2020)
IOT94 iot based fire alarm (2020)
IOT95 vehicle tracking system (2020)
IOT96 design fabication of safety device in subscribale power (2020)` },
  { slug:'raspberry-pi', departmentSlug:'raspberry-pi-projects', prefix:'RS', label:'Raspberry Pi Projects', categorySlug:'hardware-projects',
    raw: `RS01 A Raspberry Pi Controlled Cloud Based Air and Sound Pollution Monitoring System with Temperature and Humidity Sensing
RS02 Design of Smart Mirror Based on Raspberry Pi
RS03 Voice Recognition by Google Home and Raspberry Pi for Smart Socket Control
RS04 Controlling the Temperature Reactor Based on Raspberry Pi System Control
RS05 Raspberry Pi 2 Based Prepaid Electricity Billing System for Below Poverty
RS06 Implementation of Machine Learning for Gender Detection Using CNN on Raspberry Pi Platform
RS07 Raspberry Pi and Computers-Based Face Detection and Recognition System
RS08 Automated Blood Bank System Using Raspberry Pi
RS09 Development of IoT Mining Machine for Twitter Sentiment Analysis: Mining in the Cloud and Results on the Mirror
RS10 Recognition of Human Fall Events Based on Single Tri-Axial Gyroscope
RS11 Running License Plate Recognition (LPR) Algorithms on Smart Surveillance Cameras: A Feasibility Analysis` },
  { slug:'power-electronics', departmentSlug:'power-electronics-projects', prefix:'PE', label:'Power Electronics', categorySlug:'hardware-projects',
    raw: `PE01 - Observer-Based Fault Tolerant Control for a Class of Nonlinear Systems via Filter and Neural Network
PE01 - Switching Transition Control to Improve Efficiency of a DC/DC Power Electronic System
PE01 - Analytical Approach for Fast Frequency Response Control of VSC HVDC
PE01 - Technical and Financial Impacts on Distribution Systems of Integrating Batteries Controlled by Uncoordinated Strategies
PE01 - Distributed Moving Horizon Estimation via Operator Splitting for Automated Robust Power System State Estimation
PE01 - Parameter-Adaptation-Based Virtual DC Motor Control Method for Energy Storage Converter
PE01 - Fast-Slow-Scale Interaction Induced Parallel Resonance and its Suppression in Voltage Source Converters
PE01 - Time-Varying Boundary Layer Based Iterative Learning Control for Nonlinearly Parametric Time-Delay Systems With Arbitrary Initial Errors and Iteration-Varying Reference Trajectories
PE01 - Effect of Various Incremental Conductance MPPT Methods on the Charging of Battery Load Feed by Solar Panel
PE01 - LMSRE-Based Adaptive PI Controller for Enhancing the Performance of an Autonomous Operation of Microgrids
PE01 - An Improved Bipolar Voltage Boost AC Voltage Controller With Reduced Switching Transistors
PE01 - Short-Term Scheduling of a Renewable-Based Microgrid: Stochastic/Economic Battery Modeling
PE01 - 3GPP NR V2X Mode 2: Overview, Models and System-Level Evaluation
PE01 - Masked SABL: A Long Lasting Side-Channel Protection Design Methodology
PE01 - Study on Battery Charging Strategy of Electric Vehicles Considering Battery Capacity
PE01 - An Improved Three-Stages Cascading Passivity-Based Control of Grid-Connected LCL Converter in Unbalanced Weak Grid Condition
PE01 - An Average Consensus Algorithm for Seamless Synchronization of Andronov-Hopf Oscillator Based Multi-Bus Microgrids
PE01 - Extended Geometric Feature Extraction Process for Detecting Multiple Frequency Oscillations in KEPCO System
PE01 - Extended Geometric Feature Extraction Process for Detecting Multiple Frequency Oscillations in KEPCO System
PE01 - Fuzzy Logic Control for Solar PV Fed Modular Multilevel Inverter Towards Marine Water Pumping Applications
PE01 - A Comprehensive Review of Microgrid Control Mechanism and Impact Assessment for Hybrid Renewable Energy Integration
PE01 - Exploiting the Inherent Flexibility in Transmission Network for Optimal Scheduling, Wind Power Utilization, and Network Congestion Management
PE01 - Review of Methods to Accelerate Electromagnetic Transient Simulation of Power Systems
PE01 - A Double-Square-Based Electrode Sequence Learning Method for Odor Concentration Identification Using EEG Signals
PE01 - Design and Application of a Self-Powered Dual-Stage Circuit for Piezoelectric Energy Harvesting Systems
PE01 - A 2.5MW Wind Turbine TL-EMPC Yaw Strategy Based on Ideal Wind Measurement By LiDAR
PE01 - An Active Voltage Stabilizer for a DC Microgrid System
PE01 - Parallel and Nonparallel Distributed Compensation Controller Design for T-S Fuzzy Discrete Singular Systems With Distinct Difference Item Matrices
PE01 - A Transformer-Less Voltage Equalizer for Energy Storage Cells Based on Double-Tiered Multi-Stacked Converters
PE01 - An Improved Three-Stages Cascading Passivity-Based Control of Grid-Connected LCL Converter in Unbalanced Weak Grid Condition
PE02 - Study on Battery Charging Strategy of Electric Vehicles Considering Battery Capacity
PE03 - Extended Geometric Feature Extraction Process for Detecting Multiple Frequency Oscillations in KEPCO System
PE03 - Parameter Adjustment for the Droop Control Operating a Discharge PEC in PMG-Based WECSs With Generator-Charged Battery Units
PE04 - Fuzzy Logic Control for Solar PV Fed Modular Multilevel Inverter Towards Marine Water Pumping Applications
PE06 - A Comprehensive Review of Microgrid Control Mechanism and Impact Assessment for Hybrid Renewable Energy Integration
PE07 - Review of Methods to Accelerate Electromagnetic Transient Simulation of Power Systems
PE08 - Reliability of Silicon Battery Technology and Power Electronics Based Energy Conversion
PE09 - Design and Application of a Self-Powered Dual-Stage Circuit for Piezoelectric Energy Harvesting Systems
PE010 - An Active Voltage Stabilizer for a DC Microgrid System
PE11 - A Transformer-Less Voltage Equalizer for Energy Storage Cells Based on Double-Tiered Multi-Stacked Converters
PE12 - Modified Phase-Shift Scheme for Optimal Transient Response of Dual-Active-Bridge DC/DC Converters Considering the Resistive Impact
PE13 - The Evolution of Faster-Than-Nyquist Signaling
PE14 - WBG-Based PEBB Module for High Reliability Power Converters
PE15 - Voltage Lift Switched Inductor Double Leg Converter With Extended Duty Ratio for DC Microgrid Application
PE16 - Voltage Lift Switched Inductor Double Leg Converter With Extended Duty Ratio for DC Microgrid Application
PE17 - Comparative Analysis of Hybrid NPP and NPC Seven-Level Inverter With Switched-Capacitor
PE18 - Improved Dynamic Response of DC Microgrid Under Transient Condition Using Inertia by Virtual Generation
PE19 - Robust Adaptive Beamforming Based on Low-Complexity Discrete Fourier Transform Spatial Sampling
PE20 - An Experimental Investigation on Output Power Enhancement With Offline Reconfiguration for Non-Uniform Aging Photovoltaic Array to Maximise Economic Benefit
PE21 - On the Generalization and Reliability of Single Radar-Based Human Activity Recognition
PE21 - Polarity Effect of Impulse Conditioning Characteristics under a Uniform Electric Field in Vacuum
PE22 - Space Charge Behavior of Quantum Dot-Doped Polystyrene Polymers
PE23 - A Method of Tuning Frequency in S-Band Continuous-Wave Magnetron
PE24 - MOPGO: A New Physics-Based Multi-Objective Plasma Generation Optimizer for Solving Structural Optimization Problems
PE25 - Machine Learning Based Intentional Islanding Algorithm for DERs in Disaster Management
PE26 - A Sub-Synchronous Oscillation Suppression Strategy for Doubly Fed Wind Power Generation System
PE27 - Faulty Line Identification Method Based on Bayesian Optimization for Distribution Network
PE28 - A Unified Power Flow Controller Using a Power Electronics Integrated Transformer
PE29 - Carrier-Based Digital PWM and Multirate Technique of a Cascaded H-Bridge Converter for Power Electronic Traction Transformers
PE30 - Port Controlled Hamiltonian Modeling and IDA-PBC Control of Dual Active Bridge Converters for DC Microgrids
PE31 - A network-based approach for modeling resonant capacitive wireless power transfer systems
PE32 - Interpolation algorithm considering simultaneous solution and instantaneous solution for power electronics electromagnetic transient simulation
PE33 - A Multi-Load Wireless Power Transfer System With Series-Parallel-Series Compensation
PE34 - Electrical and Electronic Technologies in More-Electric Aircraft: A Review
PE35 - Pressureless Silver Sintering on Nickel for Power Module Packaging
PE36 - Transient Behaviors of Multiscale Megawatt Power Electronics Systems–Part II: Design Techniques and Practical Applications
PE37 - Transient Behaviors of Multiscale Megawatt Power Electronics Systems–Part I: Characteristics and Analysis
PE38 - Computer-Aided Identification of Equivalent Power Electronics Converters
PE39 - Improving Onboard Converter Reliability for More Electric Aircraft With Lifetime-Based Control
PE40 - Design and Optimization of a Solar Power Conversion System for Space Applications
PE41 - A Comprehensive Review of Maritime Microgrids: System Architectures, Energy Efficiency, Power Quality, and Regulations
PE41 - Mitigation of Interharmonics in PV Systems With Maximum Power Point Tracking Modification
PE42 - Research on AC & DC hybrid power supply system with high-proportion renewable energy of data centre
PE43 - Modeling of power supplies for power modulators with LTspice
PE44 - Power Quality Control of Smart Hybrid AC/DC Microgrids: An Overview
PE45 - High-Frequency Three-Phase Interleaved LLC Resonant Converter With GaN Devices and Integrated Planar Magnetics
PE46 - A review of gallium nitride power device and its applications in motor drive
PE47 - Review of Power Conversion and Energy Management for Low-Power, Low-Voltage Energy Harvesting Powered Wireless Sensors
PE48 - Current-Sensorless Power Factor Correction With Predictive Controllers
PE49 - Systematic Reliability Modeling and Evaluation for On-Board POWER ELECTRONICSs of More Electric Aircrafts
PE50 - Direct Power Control Method With Minimum Reactive Power Reference for Three-Phase AC-to-DC Matrix Rectifiers Using Space Vector Modulation
PE51 - Energy Management and Control Strategy of Photovoltaic/Battery Hybrid Distributed Power Generation Systems With an Integrated Three-Port Power Converter
PE52 - Design and Experiment of a High Average Power Ku-Band TE01 Mode Gyro-TWT
PE53 - Collaborative unbalance compensation method for high-speed railway traction power supply system considering energy feedback
PE54 - Predictive Power Control for DFIG: A FARE-Based Weighting Matrices Approach
PE55 - Auxiliary Power Supply for Medium-Voltage Power Converters: Topology and Control
PE56 - Optimal Phase-Shift Control to Minimize Reactive Power for a Dual Active Bridge DC–DC Converter
PE57 - Multivariable High-Frequency Input-Admittance of Grid-Connected Converters: Modeling, Validation, and Implications on Stability
PE58 - Measurement of Lightning-Induced Overvoltage in Power Distribution Lines Using Ceramic-Capacitor Insulator
PE59 - Gate-driver circuit with a variable supply voltage to influence the switching losses
PE60 - Fully Implantable Cochlear Implant Interface Electronics With 51.2-�W Front-End Circuit
PE61 - An Efficient Power Management Circuit Based on Quasi Maximum Power Point Tracking With Bidirectional Intermittent Adjustment for Vibration Energy Harvesting
PE62 - Multi-frequency power system for renewable source integration in smart grid
PE63 - Time Domain Analysis of Reactive Components and Optimal Modulation for Isolated Dual Active Bridge DC/DC Converters
PE64 - Interleaved Resonant Boost Inverter Featuring SiC Module for High Performance Induction Heating
PE65 - Maximum Boost Control of Diode-assisted Buckboost Voltage Source Inverter with Minimum Switching Frequency
PE66 - Modeling and Optimization of a Zero Voltage Switching Inverter for High Efficiency and Miniaturization
PE67 - A New Class of Single-Phase High-Frequency Isolated Z-Source AC-AC Converters with Reduced Passive Components
PE68 - A Novel Nine-Level Inverter Employing One Voltage Source and Reduced Components as High Frequency AC Power Source
PE69 - Enhanced-Boost Quasi-Z-Source Inverters with Two Switched Impedance Network
PE70 - High Voltage Gain Half-Bridge Z-Source Inverter with Low Voltage Stress on Capacitors
PE71 - Quasi Cascaded H-Bridge Five-Level Boost Inverter
PE72 - Steady-State Analysis and Design Considerations of High Voltage Gain Switched Z-Source Inverter with Continuous Input Current
PE73 - A Novel Method of Reducing Commutation Torque Ripple for Brushless DC Motor Based on Cuk Converter
PE74 - Commutation Torque Ripple Reduction in BLDC Motor Using Modified SEPIC Converter and Three-level NPC Inverter
PE75 - Commutation Torque Ripple Suppression Strategy for Brushless DC Motors With a Novel Non-inductive Boost Front End
PE76 - Design and Demonstration of High Power Density Inverter for Aircraft Applications
PE77 - Quasi-Z-Source Indirect Matrix Converter Fed Induction Motor Drive for Flow Control of Dye in Paper Mill
PE78 - A New Integration Method for an Electric Vehicle Wireless Charging System Using LCC Compensation Topology: Analysis and Design
PE79 - Bidirectional Current-Fed-Half-Bridge (C)(LC)–(LC) Configuration for Inductive Wireless Power Transfer System
PE80 - Higher Order Compensation for Inductive-Power-Transfer Converters with Constant-Voltage or Constant-Current Output Combating Transformer Parameter Constraints
PE81 - Modeling and Analysis of AC Output Power Factor for Wireless Chargers in Electric Vehicles
PE82 - SiC based Z-Source Resonant Converter with Constant Frequency and Load Regulation for EV Wireless Charger
PE83 - Simultaneous Wireless Power/Data Transfer for Electric Vehicle Charging
PE84 - A cascaded Couple Inductor-Reverse high step up converter integrating three-winding coupled inductor and diode-capacitor technique
PE85 - A New Negative Output Buck-Boost Converter with Wide Conversion Ratio
PE86 - A Novel Structure for Single Switch Non-Isolated Transformerless Buck-Boost dc-dc Converter
PE87 - Analysis and Design of Impulse Commutated Zero Current Switching Single Inductor Current-fed Three-phase Push-pull Converter
PE88 - Design and Analysis of a Class of Zero Fundamental Ripple Converters
PE89 - High-Efficiency Asymmetric Forward-Flyback Converter for Wide Output Power Range
PE90 - Passive Regenerative and Dissipative Snubber Cells for Isolated SEPIC Converters: Analysis, Design, and Comparison
PE91 - A Dual Buck-Boost AC/DC Converter for DC Nano--Grid with Three Terminal Outputs
PE92 - Analysis and Design of an Input-Series Two-Transistor Forward Converter for High-Input Voltage Multiple-Output Applications` },
  { slug:'power-system', departmentSlug:'power-system-projects', prefix:'PS', label:'Power System', categorySlug:'hardware-projects',
    raw: `PS01 - Energy Management and Control Strategy of Photovoltaic/Battery Hybrid Distributed Power Generation Systems With an Integrated Three-Port Power Converter
PS02 - Microgrid Energy Management System for Reducing Required Power Reserves
PS03 - An Ultra-Low Power Multi-Level Power-on Reset for Fine-Grained Power Management Strategies
PS04 - Stochastic Multi-objective Economic/Emission Energy Management of a Microgrid in Presence of Combined Heat and Power Systems
PS05 - Hybrid PEM Fuel-Cell-Solar Power System Design for Electric Boat with MPPT System and Fuzzy Energy Management
PS06 - Congestion Management based Optimal Sizing of PV System using MultiVerse Optimization Algorithm
PS07 - Digitalized-Management Voltage-Domain Programmable Mechanisms for Dual-Vdd Low-Power Embedded Digital Systems
PS08 - Advanced Online Volt/var(Q) Control System for Optimal Voltage Profile
PS09 - Fuzzy Power Management for Internet of Things (IOT) Wireless Sensor Nodes
PS10 - Economic Operation Platform for Power Grid Company
PS11 - One-day ahead predictive management of building hybrid power system improving energy cost and batteries lifetime
PS12 - Impact of Renewable Energies Integration in Interconnected Power System: Transmission-Distribution
PS13 - Virtual power plant energy optimisation in smart grids
PS14 - Design and Implementation of a Fully Controllable Cyber-Physical System for Testing Energy Storage Systems
PS15 - Innovative Practice of Line Loss Management Model Based on Big Data
PS16 - Energy management system for a remote renewable fuel cell system
PS17 - Asset Performance Enhancement Initiatives on Major Switchgears and Transformers in CLP Power Hong Kong
PS18 - An Energy Management System With Optimum Reserve Power Procurement Function for Microgrid Resilience Improvement
PS19 - Management of Mobile Energy Generation and Storage System
PS20 - Energy Storage System Application in MEA Building
PS21 - The Improvement of "Management of Nonconformities and Corrective Actions" Process in the Design of the Power Supply System of Tram Lines
PS22 - Review of Power Conversion and Energy Management for Low-Power, Low-Voltage Energy Harvesting Powered Wireless Sensors
PS23 - Automated Integration of Dynamic Power Management into FPGA-Based Design
PS24 - Architecture Design of Communication and Backhaul for UAVs in Power Emergency Communication
PS25 - An Ordered Curtailment Strategy for Offshore Wind Power Under Extreme Weather Conditions Considering the Resilience of the Grid
PS26 - Hybrid Access in Storage-class Memory-aware Low Power Virtual Memory System
PS27 - Research on Wide-area Distributed Power Quality Data Fusion Technology of Power Grid
PS28 - Predictive Control of Flexible Resources for Demand Response in Active Distribution Networks
PS29 - A Novel Multi-mode Electric Power Emergency Communication System
PS30 - Dynamic load-shedding for enhancement of power system stability for the Lesotho 132 kV transmission network
PS31 - Study of Coordinated Reactive Power Control for Distribution Grid Voltage Regulation with Photovoltaic Systems
PS32 - Electrical and Electronic Technologies in More-Electric Aircraft: A Review
PS33 - Application of micro-grid control system in smart park
PS34 - Impact of Control Systems on Power Quality at Common DC Bus in DC Grid
PS35 - Integrated Control of Renewable Energy and Fault Restoration for Distribution Systems
PS36 - Total Harmonics Distortion (THD) with PV System Integration in Smart Grids: Case Study
PS37 - Risk Mitigation Strategies for Emergency Power Upgrades in Critical Facilities
PS38 - Modified Power Reserve Management Solution in Power System Considering Frequency Constraints
PS39 - Research on Linkage Model of Network Resource Survey and Vulnerability Detection in Power Information System
PS40 - A Review of Power System Flexibility With High Penetration of Renewables
PS41 - Day-ahead scheduling of integrated electricity and district heating system with an aggregated model of buildings for wind power accommodation
PS42 - A Family of Neutral-Point-Clamped Circuits of Single-Phase PV Inverters: Generalized Principle and Implementation
PS43 - A Highly Efficient and Reliable Inverter Configuration Based Cascaded Multi-Level Inverter for PV Systems
PS44 - A Multilevel Transformerless Inverter employing Ground Connection between PV Negative Terminal and Grid Neutral point
PS45 - A New Six-Switch Five-Level Active Neutral Point Clamped Inverter for PV Applications
PS46 - A Novel Single Stage Single Phase Reconfigurable Inverter Topology for a Solar Powered Hybrid AC/DC Home
PS47 - A Single-Phase Transformerless Inverter with Charge Pump Circuit Concept for Grid-Tied PV Applications
PS48 - An Improved Zero-Current-Switching Single-Phase Transformerless PV H6 Inverter with Switching Loss-Free
PS49 - Delta Power Control Strategy for Multi-String Grid-Connected PV Inverters
PS50 - Design of Cuk Derived Transformerless Common Grounded PV Micro-inverter in CCM
PS51 - Modified Single-Phase Single-Stage Grid-tied Flying Inductor Inverter with MPPT and Suppressed Leakage Current
PS52 - Modulation Technique for Single-Phase Transformerless Photovoltaic Inverters with Reactive Power Capability
PS53 - Non-linear PWM Controlled Single-phase Boost Mode Grid-Connected Photovoltaic Inverter with Limited Storage Inductance Current
PS54 - Reactive Power Control for Single-phase Grid-tie Inverters using Quasi Sinusoidal Waveform
PS55 - Single-stage Three-phase Current-source Photovoltaic Grid-connected Inverter with High Voltage Transmission Ratio
PS56 - A Medium Frequency Transformer-Based Wind Energy Conversion System Used for Current Source Converter Based Offshore Wind Farm
PS57 - Bipolar Operation Investigation of Current Source Converter-Based Wind Energy Conversion Systems
PS58 - Control Strategy of Wind Turbine Based on Permanent Magnet Synchronous Generator and Energy Storage for Stand-Alone Systems
PS59 - Novel Isolated Power Conditioning Unit for Micro Wind Turbine Applications
PS60 - Replacing the Grid Interface Transformer in Wind Energy Conversion System With Solid-State Transformer
PS61 - A Decentralized Dynamic Power Sharing Strategy for Hybrid Energy Storage System in Autonomous DC Microgrid
PS62 - Bi-Directional Single-Stage Grid-Connected Inverter for Battery Energy Storage System
PS63 - Control of Hybrid AC/DC Microgrid Involving Energy Storage and Pulsed Loads
PS64 - Electric Vehicle Charging Station with an Energy Storage Stage for Split-DC Bus Voltage Balancing
PS65 - Hybrid Energy Storage System MicroGrids Integration For Power Quality Improvement Using Four Leg Three Level NPC Inverter and Second Order Sliding Mode Control
PS66 - Analysis, Design, Modelling and Control of an Interleaved-Boost Full-Bridge Three-Port Converter for Hybrid Renewable Energy Systems
PS67 - Design and Implementation of an Amorphous High Frequency Transformer Coupling Multiple Converters in a Smart Micro Grid
PS68 - Dual-DC-Port Asymmetrical Multi-Level Inverters with Reduced Conversion Stages and Enhanced Conversion Efficiency
PS69 - Dual-Transformer based Asymmetrical Triple-Port Active Bridge (DT-ATAB) Isolated DC-DC Converter
PS70 - A 4-Switch Single-Stage Single-Phase Buck-Boost Inverter
PS71 - A Highly Reliable and High Efficiency Quasi Single-Stage Buck-Boost Inverter` },
];

function techFor(slug){
  if (slug==='embedded') return ['Arduino/ARM/8051 Microcontroller','Embedded C','Sensors & Actuators','GSM/GPS/Wi-Fi Modules','Power Supply & PCB Design'];
  if (slug==='iot') return ['IoT Sensors','ESP32/Arduino/Raspberry Pi','MQTT/HTTP Cloud Platform','Python/Embedded C','Mobile/Web Dashboard'];
  if (slug==='raspberry-pi') return ['Raspberry Pi','Python','Camera/Sensor Modules','Linux/IoT Services','Cloud/Web Interface'];
  if (slug==='power-electronics') return ['MATLAB/Simulink','Power Converters/Inverters','MOSFET/IGBT Devices','DSP/Microcontroller Control','PWM & Protection Circuits'];
  if (slug==='power-system') return ['MATLAB/Simulink','Power System Analysis Tools','Renewable/Grid Components','Protection & Control Systems','Simulation & Monitoring Tools'];
  return ['Hardware Components','Microcontroller','Simulation Tools'];
}

function priceFor(title, slug){
  let price = 3500;
  const t=title.toLowerCase();
  if (hasAny(t,['iot','cloud','wireless','gsm','gps','zigbee','bluetooth','lora','rfid'])) price += 700;
  if (hasAny(t,['machine learning','deep learning','neural','ai','image processing','recognition'])) price += 1000;
  if (hasAny(t,['power','converter','inverter','grid','microgrid','mppt','battery','hvdc','transformer'])) price += 900;
  if (hasAny(t,['monitoring','tracking','security','smart','automation','control'])) price += 500;
  if (slug==='power-electronics'||slug==='power-system') price += 500;
  return Math.min(7999, Math.max(3500, Math.round(price/100)*100));
}

function buildContent(title, slug, label, originalCode){
  const subject = clean(title);
  const t = subject.toLowerCase();
  const tech = techFor(slug);
  const isIot = slug==='iot' || hasAny(t,['iot','cloud','mqtt','wireless sensor']);
  const isPower = slug==='power-electronics'||slug==='power-system'||hasAny(t,['power','converter','inverter','grid','microgrid']);
  const hw = isPower
    ? ['Power Supply/Source Module','Converter/Inverter or Power Circuit Components','Controller/DSP/Microcontroller as required','Voltage/Current Sensors','Load/Measurement Instruments']
    : ['Microcontroller/Processor Board','Sensors/Modules as per project requirement','Communication Module (GSM/GPS/Wi-Fi/Bluetooth/Zigbee as applicable)','Power Supply/Battery Unit','Display/Actuator/Output Devices'];
  const sw = isPower
    ? ['MATLAB/Simulink or equivalent simulation tool','Code Composer Studio/Keil/Arduino IDE as required','PCB/Design tools if hardware prototype is built','Documentation tools']
    : ['Arduino IDE / Embedded C / Python as required','Simulation tools (Proteus/MATLAB as applicable)','Cloud/Mobile dashboard tools if IoT-enabled','Documentation tools'];
  const overview = `${subject} is a ${label} project designed to implement the concept described in the title using practical hardware/software integration. The project focuses on reliable operation, clear module design, and demonstrable outputs for academic and prototype development.`;
  const intro = `${subject} addresses a real-world requirement through a ${label.toLowerCase()}-based solution. The system combines relevant components, control logic, and monitoring/output mechanisms to improve efficiency, safety, or performance for the target application.`;
  const problem = `Conventional methods related to ${subject.toLowerCase()} can be manual, less efficient, or lacking real-time monitoring and control. There is a need for a structured ${label.toLowerCase()} solution that provides accurate operation, better visibility, and dependable results.`;
  const existing = `Existing solutions in this area may rely on manual supervision, isolated components, or limited automation. This can cause delayed response, reduced efficiency, and difficulty in tracking system status.`;
  const disadv = ['Limited automation or monitoring in traditional approaches.','Higher manual effort and slower response time.','Reduced accuracy or reliability under varying conditions.','Difficult maintenance and limited scalability.','Insufficient real-time data or control in many setups.'].join('\n');
  const proposed = `The proposed ${subject} system uses ${label.toLowerCase()} design principles to provide an improved and organized solution. ${isIot ? 'It integrates sensing, communication, and cloud/dashboard monitoring for real-time visibility.' : isPower ? 'It applies power electronic/control techniques to improve performance, efficiency, and reliability.' : 'It uses embedded control, sensing, and output modules for reliable operation.'}`;
  const objectives = [`To design and implement ${subject}.`,`To improve reliability, efficiency, and usability of the target application.`,`To integrate appropriate ${label.toLowerCase()} components and control logic.`,`To monitor/process outputs and provide meaningful results.`,`To create a demonstrable prototype/model with clear documentation.`].join('\n');
  const methodology = `The project is developed through requirement study, block diagram design, component selection, hardware/software implementation, testing, and validation. ${isPower ? 'Simulation and control verification are used before final performance evaluation.' : 'Sensor/input data is processed by the controller and converted into actionable outputs or alerts.'}`;
  const architecture = isPower ? 'Power source/input, conversion/control stage, sensing/feedback, controller/driver circuit, load/output, and monitoring/protection modules.' : 'Input/sensor layer, controller/processing unit, communication/control logic, actuator/output layer, and monitoring/power management.';
  const modules = ['Input/Sensing Module', isIot?'Communication/IoT Module':isPower?'Power Conversion/Control Module':'Controller/Processing Module', isPower?'Feedback/Measurement Module':'Output/Actuator Module', 'Monitoring/Alert Module', 'Power & System Management'];
  const moduleDesc = modules.map((m,i)=>`${i+1}. ${m}: ${m==='Input/Sensing Module'?'Collects input signals or sensor data required for the project operation.':m==='Communication/IoT Module'?'Transfers data to cloud/mobile/dashboard services for remote monitoring and control.':m==='Power Conversion/Control Module'?'Handles conversion, switching, and control of electrical power based on project requirements.':m==='Controller/Processing Module'?'Processes inputs and executes the control logic for system operation.':m==='Feedback/Measurement Module'?'Measures voltage/current/performance parameters for stable control and analysis.':m==='Output/Actuator Module'?'Produces the required output action, indication, or control response.':m==='Monitoring/Alert Module'?'Displays status, logs events, and generates alerts/notifications when needed.':'Manages power supply, protection, and overall system reliability.'}`).join('\n');
  const advantages = ['Improves automation and operational efficiency.','Provides reliable monitoring/control for the target application.','Reduces manual effort and response delay.','Can be extended with additional sensors/features.','Suitable for academic prototype and real-world adaptation.'].join('\n');
  const disadvantages = ['Requires correct component selection and calibration.','Hardware setup may need careful testing and maintenance.','Performance depends on environmental and operating conditions.'].join('\n');
  const apps = [`${label} applications in the domain of ${subject.toLowerCase()}.`,'Academic final year prototype demonstration.','Smart monitoring/control systems in relevant industries.','Foundation for product-level enhancement.'].join('\n');
  const future = ['Add cloud analytics/mobile app integration.','Improve energy efficiency and fault tolerance.','Add more sensors/advanced control algorithms.','Develop compact PCB/product-ready prototype.'].join('\n');
  return { overview,intro,problem,existing,disadv,proposed,objectives,methodology,architecture,modules:modules.join('\n'),moduleDesc,technology:tech.slice(0,4).join(', '),techDetail:tech.join(', '),sw:sw.join('\n'),hw:hw.join('\n'),adv:advantages,dis:disadvantages,apps,future };
}

async function main(){
  let conn;
  const report = [];
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ieee_projects_madurai_new',
      ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}),
    });

    const [sourceCodeCols] = await conn.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'projects' AND COLUMN_NAME = 'source_code'`
    );
    const hasSourceCodeColumn = sourceCodeCols.length > 0;

    // Validate all category, department, and domain mappings before altering schema or inserting anything.
    const resolved = [];
    for (const cfg of DOMAINS) {
      const [[cat]] = await conn.query('SELECT id,slug FROM categories WHERE slug=?', [cfg.categorySlug]);
      if (!cat) {
        throw new Error(`Missing category "${cfg.categorySlug}" for domain "${cfg.slug}"`);
      }
      const [[dept]] = await conn.query(
        'SELECT id,slug,name FROM departments WHERE slug=? AND category_id=?',
        [cfg.departmentSlug, cat.id]
      );
      if (!dept) {
        throw new Error(`Missing department "${cfg.departmentSlug}" under category "${cfg.categorySlug}" (id=${cat.id}) for domain "${cfg.slug}"`);
      }
      const candidateSlugs = cfg.domainSlugs || [cfg.slug];
      const placeholders = candidateSlugs.map(() => '?').join(',');
      const [domainRows] = await conn.query(
        `SELECT id,slug,name FROM domains WHERE department_id=? AND slug IN (${placeholders})`,
        [dept.id, ...candidateSlugs]
      );
      if (domainRows.length === 0) {
        throw new Error(`Missing domain for "${cfg.slug}" under department "${dept.slug}" (id=${dept.id}); checked slug(s): ${candidateSlugs.join(', ')}`);
      }
      if (domainRows.length > 1) {
        throw new Error(`Ambiguous domain for "${cfg.slug}" under department "${dept.slug}" (id=${dept.id}): matched ${domainRows.map((d) => d.slug).join(', ')}`);
      }
      resolved.push({ cfg, cat, dept, domain: domainRows[0] });
    }

    if (!hasSourceCodeColumn) {
      console.log('NOTE: projects.source_code column does not exist. The script will continue without altering the projects table; source_code will be omitted from inserts/selects.');
    }

    // TiDB production may not have AUTO_INCREMENT on projects.id; assign explicit IDs.
    const [[idRow]] = await conn.query('SELECT COALESCE(MAX(id), 0) AS max_id FROM projects');
    let nextProjectId = Number(idRow.max_id) + 1;
    if (!Number.isInteger(nextProjectId) || nextProjectId < 1) {
      throw new Error(`Invalid next project id computed from projects table: ${idRow.max_id}`);
    }
    console.log(`${dryRun ? '[DRY-RUN] ' : ''}Starting project id: ${nextProjectId} (current MAX(id)=${idRow.max_id})`);

    for (const { cfg, cat, dept, domain } of resolved) {
      const records = parseLines(cfg.raw, cfg.prefix);
      const r = { domain: cfg.slug, department: dept.slug, dbDepartmentId: dept.id, dbDomainId: domain.id, dbDomainSlug: domain.slug, prefix: cfg.prefix, dryRun, received: records.length, imported: 0, existing: 0, duplicateTitlesInInput: [], duplicateOriginalCodesInInput: [], malformedCodes: [], failed: [], generatedCodes: [] };
      const codeSeen = new Map();
      const titleSeen = new Map();
      records.forEach((rec, i) => {
        const ck = clean(rec.originalCode).toUpperCase();
        const tk = normTitle(rec.title);
        if (rec.malformed) r.malformedCodes.push({ line: rec.line, originalCode: rec.originalCode, title: rec.title });
        if (codeSeen.has(ck)) r.duplicateOriginalCodesInInput.push({ originalCode: rec.originalCode, firstIndex: codeSeen.get(ck)+1, duplicateIndex: i+1, title: rec.title });
        else codeSeen.set(ck, i);
        if (titleSeen.has(tk)) r.duplicateTitlesInInput.push({ title: rec.title, firstIndex: titleSeen.get(tk)+1, duplicateIndex: i+1 });
        else titleSeen.set(tk, i);
      });

      const selectCols = hasSourceCodeColumn
        ? 'id,project_code,title,source_code'
        : 'id,project_code,title,NULL AS source_code';
      const [existingRows] = await conn.query(`SELECT ${selectCols} FROM projects WHERE category_id=? AND department_id=? AND domain_id=?`, [cat.id, dept.id, domain.id]);
      const existingByTitleAndSource = new Map();
      for (const row of existingRows) {
        const k = `${normTitle(row.title)}||${clean(row.source_code||'').toUpperCase()}`;
        existingByTitleAndSource.set(k, row);
      }

      const [codeRows] = await conn.query('SELECT project_code FROM projects WHERE project_code REGEXP ?', [`^${cfg.prefix}_[0-9]+$`]);
      let maxN = 0;
      for (const row of codeRows) { const m=String(row.project_code).match(new RegExp(`^${cfg.prefix}_(\\d+)$`)); if(m) maxN=Math.max(maxN,Number(m[1])); }
      const assignedCodes = new Set([
        ...existingRows.map(x=>String(x.project_code)),
        ...codeRows.map(x=>String(x.project_code)),
      ]);

      const processDomain = async (nextValueStart) => {
        let nextValue = nextValueStart;
        for (let i=0;i<records.length;i++) {
          const rec = records[i];
          const title = clean(rec.title);
          const originalCode = clean(rec.originalCode).toUpperCase();
          const key = `${normTitle(title)}||${originalCode}`;
          if (existingByTitleAndSource.has(key)) { r.existing++; assignedCodes.add(String(existingByTitleAndSource.get(key).project_code)); continue; }

          let seq = nextValue;
          let code = formatProjectCode(cfg.prefix, seq);
          while (assignedCodes.has(code)) { seq++; code = formatProjectCode(cfg.prefix, seq); }
          nextValue = seq + 1;

          if (dryRun) {
            r.imported++;
            r.generatedCodes.push({ originalCode, generatedCode: code, title, id: null });
            assignedCodes.add(code);
            existingByTitleAndSource.set(key, { id: null, project_code: code, title, source_code: originalCode });
            continue;
          }

          const ctn = buildContent(title, cfg.slug, cfg.label, originalCode);
          const now = new Date();
          const slug = `${slugify(title)}-${slugify(code)}`.slice(0,180);
          const price = priceFor(title, cfg.slug);
          try {
            const newId = nextProjectId;
            const baseCols = `id,project_code,title,slug,category_id,department_id,domain_id,
                short_description,description,technology,image_url,price,duration,project_level,
                featured,status,created_at,updated_at,
                abstract,problem_statement,existing_system,proposed_system,system_architecture,
                objectives,features,modules,technologies_detail,software_requirements,hardware_requirements,
                advantages,applications,future_scope,demo_video_url,
                difficulty_level,project_type,implementation_methodology,ieee_reference,reference_year,
                reference_link,reference_status,reference_doi,
                introduction,disadvantages,module_description,discount_percent,
                base_paper_url,base_paper_file,video_url,video_file,
                base_paper_title,base_paper_authors,base_paper_journal,base_paper_year,base_paper_doi,
                base_paper_summary,base_paper_contribution,conclusion,
                base_paper_publisher,base_paper_publication,base_paper_keywords,base_paper_publication_type,
                base_paper_citation,base_paper_pdf_url,base_paper_verified,base_paper_source,base_paper_abstract`;
            const cols = hasSourceCodeColumn ? `${baseCols},source_code` : baseCols;
            const baseVals = [newId,code,title,slug,cat.id,dept.id,domain.id,
               ctn.overview,ctn.overview,ctn.technology,null,price,'3 - 6 months','Final Year',
               0,1,now,now,
               ctn.overview,ctn.problem,ctn.existing,ctn.proposed,ctn.architecture,
               ctn.objectives,ctn.adv,ctn.modules,ctn.techDetail,ctn.sw,ctn.hw,
               ctn.adv,ctn.apps,ctn.future,null,
               'Intermediate','Hardware Project',ctn.methodology,null,null,
               null,'unverified',null,
               ctn.intro,ctn.disadv,ctn.moduleDesc,0,
               null,null,null,null,
               null,null,null,null,null,
               null,null,null,
               null,null,null,null,
               null,null,0,null,null];
            const vals = hasSourceCodeColumn ? [...baseVals, originalCode] : baseVals;
            await conn.query(
              `INSERT INTO projects (${cols}) VALUES (${Array(vals.length).fill('?').join(',')})`,
              vals
            );
            nextProjectId = newId + 1; // increment only after a successful insert
            r.imported++;
            r.generatedCodes.push({ originalCode, generatedCode: code, title, id: newId });
            assignedCodes.add(code);
            existingByTitleAndSource.set(key, { id: newId, project_code: code, title, source_code: originalCode });
          } catch (e) {
            r.failed.push({ title, originalCode, generatedCode: code, error: e.message });
          }
        }
        return nextValue;
      };

      if (dryRun) {
        const [[counter]] = await conn.query('SELECT next_value FROM project_code_counters WHERE prefix=?', [cfg.prefix]);
        await processDomain(Math.max(counter?.next_value||1, maxN+1));
      } else {
        await ensureCounter(conn, cfg.prefix, Math.max(1,maxN+1));
        await conn.beginTransaction();
        try {
          await conn.query('INSERT IGNORE INTO project_code_counters (prefix,next_value) VALUES (?,?)', [cfg.prefix, Math.max(1,maxN+1)]);
          const [[counter]] = await conn.query('SELECT next_value FROM project_code_counters WHERE prefix=? FOR UPDATE', [cfg.prefix]);
          const nextValue = await processDomain(Math.max(counter?.next_value||1, maxN+1));
          await conn.query('UPDATE project_code_counters SET next_value=? WHERE prefix=?', [nextValue, cfg.prefix]);
          await conn.commit();
        } catch (e) { await conn.rollback(); throw e; }
      }

      report.push({
        domain: r.domain, department: r.department, dbDomainSlug: r.dbDomainSlug, prefix: r.prefix, dryRun: r.dryRun, received: r.received, imported: r.imported, existing: r.existing,
        duplicateTitlesInInput: r.duplicateTitlesInInput.length,
        duplicateOriginalCodesInInput: r.duplicateOriginalCodesInInput.length,
        malformedCodes: r.malformedCodes.length,
        failed: r.failed.length,
        duplicateTitles: r.duplicateTitlesInInput,
        duplicateOriginalCodes: r.duplicateOriginalCodesInInput,
        malformed: r.malformedCodes,
        failedRows: r.failed,
        sampleCodes: r.generatedCodes.slice(0,5),
        lastCodes: r.generatedCodes.slice(-5),
      });
      console.log(`${dryRun ? '[DRY-RUN] ' : ''}DOMAIN ${cfg.slug} (dept=${dept.slug}#${dept.id}, domain=${domain.slug}#${domain.id}): received=${r.received} imported=${r.imported} existing=${r.existing} dupTitles=${r.duplicateTitlesInInput.length} dupCodes=${r.duplicateOriginalCodesInInput.length} malformed=${r.malformedCodes.length} failed=${r.failed.length}`);
    }

    const totals = report.reduce((acc, r) => {
      acc.received += r.received;
      acc.imported += r.imported;
      acc.skipped_existing += r.existing;
      acc.failed += r.failed;
      return acc;
    }, { received: 0, imported: 0, skipped_existing: 0, failed: 0 });
    console.log('TOTALS:', JSON.stringify(totals));
    if (dryRun) console.log('DRY RUN ONLY: No projects were inserted, schema was not altered, and project_code_counters were not modified.');
    console.log(JSON.stringify(report, null, 2));
  } finally {
    if (conn) {
      try { await Promise.race([conn.end(), new Promise((resolve) => setTimeout(resolve, 5000))]); } catch (_) {}
      try { conn.destroy(); } catch (_) {}
    }
  }
}

main().then(() => process.exit(0)).catch(e=>{ console.error(e); process.exit(1); });

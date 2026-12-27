// 图册第 1–4 组。键使用目录中的原始编号，组合条目保留逗号和空格。
window.ZXPowerMap = {
  // 发动机
  7368: {
    base:'crank',
    parts:{3:'pistons', '5, 12':'rods', 13:'crank'},
    groups:{1:'pistons', 2:'pistons', 4:'pistons', 6:'rods', 7:'rods'},
    meshes:{1:'pistonRings', 4:'wristPin', 6:'rodBearing', 7:'rodBolts'}
  },
  7334: {
    base:'crankcase', baseNear:true,
    groups:{1:['crankcase','block','head','headCover','coverL','coverR','sump']},
    near:{2:'head', 3:'head', 4:'head'}
  },
  7363: {
    base:'head', parts:{28:'head'},
    groups:{4:'block', 5:'throttle', 6:'throttle', 7:'throttle', 8:'headers', 25:'coils'},
    meshes:{4:'headGasket', 8:'exhaustStuds', 25:'sparkPlug', 27:'headBolts'}
  },
  7364: {
    base:'valves', groups:{1:'cams', 2:'cams'},
    meshes:{
      1:'cams.intakeCam', 2:'cams.exhaustCam',
      3:'intakeBucket', 4:'exhaustBucket', 7:'upperSpringSeat',
      8:['valves.intakeSpring','valves.exhaustSpring'],
      10:'lowerSpringSeat', 11:'intakeStem', 12:'exhaustStem'
    }
  },
  // 正时链随凸轮轴组拆下，与后轮驱动链分开。
  7367: {base:'cams', meshes:{3:'cams.timingChain'}},
  7362: {
    base:'headCover', parts:{1:'headCover'}, groups:{14:'coils'},
    meshes:{5:'headCoverGasket', 10:'headCoverBolts', 11:'headCoverWashers', 14:'ignitionCoil'}
  },
  7379: {
    base:'crankcase', parts:{2:'block'},
    groups:{1:'block', 3:'block', 4:'block'},
    near:{27:'headers', 28:'headers', 29:'headers'}
  },
  7377: {base:'coverR', parts:{'2, 3, 8':'coverR'}},

  // 燃油、进气和排气
  7309: {
    base:'tank', parts:{4:'tank'},
    meshes:{7:'tank.bushing', 8:'tank.sleeve', 15:'tank.pump', 19:'tank.pumpBolts'}
  },
  7323: {base:'airbox', parts:{6:'airbox'}, meshes:{7:'paperElement'}},
  7352: {base:'throttle', meshes:{8:'throttleBody', 11:'injectors', 13:'fuelRail'}},
  7336: {
    base:'headers', parts:{4:'headers', 11:'silencer'},
    groups:{10:'silencer', 12:'silencer', 13:'silencer', 14:'silencer'},
    meshes:{1:'exhaustNuts', 2:'exhaustGaskets', 3:'headers.oxygenSensors', 10:'exhaustSprings', 14:'vented-heat-shield'}
  },
  // 车上没有独立的二次补气管和碳罐模型，只展示相邻的进排气或燃油部件。
  7351: {
    base:'tank', baseNear:true,
    near:{
      1:'airbox', 2:'head', 3:'airbox', 4:'airbox', 5:'airbox', 6:'crankcase', 7:'head',
      8:'throttle', 9:'throttle', 10:'throttle', 12:'throttle', 13:'throttle', 14:'throttle'
    }
  },

  // 离合器、变速箱与末级传动
  7371: {base:'clutch', parts:{23:'clutch'}, meshes:{'1, 2, 3, 4, 6':'clutchPlates'}},
  7378: {base:'gearbox', meshes:{4:'gearbox.input', 17:['gearbox.input','gearbox.pinion']}},
  7369: {
    base:'gearbox', groups:{1:'sprockets', 2:'sprockets', 3:'sprockets'},
    meshes:{3:'frontSprocket', 7:'gearbox.output', 25:['gearbox.output','gearbox.driven']}
  },
  7370: {
    base:'selector', groups:{5:'lever'},
    meshes:{5:'shiftSpindle', 12:'shiftDrum', 17:'shiftStar', 19:'fork1', 20:'fork2', 21:'fork0', 22:'forkRail', 24:'detentSpring', 25:'detentRoller'}
  },
  // 7333 的目录编号与图上标号有两对互换，图号转换由图册统一处理。
  7333: {base:'lever', meshes:{2:'rockerArm', 3:'upperJoint', 5:'quickShiftLink', 8:'quickSensorBody', 9:'lowerJoint', 12:'pedal'}},
  // 在静态链条上选上方直线段的一节，示意连接链节。
  7335: {base:'chain', near:{1:'sprockets', 2:'sprockets'}, meshes:{3:['rollers','pins','plates'],5:'rearHugger',6:['plates','pins']}},

  // 冷却与润滑
  7338: {
    base:'radiator', parts:{2:['radiator','fan'], 4:'radiator', 5:'fan'},
    groups:{6:'coolant', 7:'coolant', 8:'coolant', 9:'coolant', 10:'coolant', 14:'coolant', 15:'coolant'},
    // 图册按发动机标注进出水，模型按散热器标注，水流方向相同。
    meshes:{3:'radiatorCap', 6:'expansionTank', 14:'radiatorInlet', 15:'radiatorOutlet'}
  },
  7365: {base:'coolant', meshes:{1:'thermostat', 2:'thermostatCover'}},
  // 机油泵在曲轴箱内，短链由离合器侧驱动。13–20 号为水泵侧零件。
  7372: {
    base:'coolant',
    groups:{1:'oilFilter', 2:'oilFilter', 3:'oilFilter', '4, 20':['crankcase','coolant'], 5:'crankcase', 6:'crankcase', 21:'crankcase', 22:'crankcase'},
    near:{7:'crankcase', 8:'crankcase', 9:'crankcase', 10:'crankcase', 11:'crankcase', 12:'crankcase'},
    meshes:{6:'oilPump', 15:'waterPumpRotor', 18:'waterPumpHousing'}
  },
  // 7373 仅有原图标号 23–39，机油泵剖视模型挂在曲轴箱节点下。
  7373: {base:'crankcase', meshes:{28:'oil-outer', 30:'oil-inner'}},
  7374: {
    base:'sump', parts:{6:'oilFilter', 7:'sump'}, groups:{3:'oilFilter', 4:'oilFilter', 5:'oilFilter'},
    meshes:{4:'filterCover', 14:'drainPlug'}
  }
};

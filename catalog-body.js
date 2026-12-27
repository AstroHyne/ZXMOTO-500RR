// 图册第 8 组。编号保留原表中的联合编号，同一件的不同配色共用模型。
window.ZXBodyMap = {
  // 前侧护板和前下侧护板共用安装总成，按接缝分别定位。底部导流罩另见 7359、7360。
  7344: {base:'sideR', parts:{1:'sideR'},meshes:{1:['sideR.paint','sideR.inner'],11:['sideR.lower','sideR.lower.inner','sideR.lowerRim']}},
  7342: {base:'sideL', parts:{5:'sideL'},meshes:{5:['sideL.paint','sideL.inner'],14:['sideL.lower','sideL.lower.inner','sideL.lowerRim']}},
  7324: {
    base:'barL',
    groups:{
      1:['barL','barR'], '5, 6':'barL', '6, 8':'barR', 6:['barL','barR'],
      9:'barR', 10:'barR', 11:'barR', 12:'barR', 13:'barR', 14:'barR'
    },
    meshes:{
      1:['barL.end','barR.end'], 2:'barL.grip', 3:'barL.switch', 4:'barL.lever',
      '5, 6':'barL.clip', '6, 8':'barR.clip', 9:'barR.switch', 10:'barR.housing', 14:'throttleSleeve'
    }
  },
  7358: {base:'pillion', parts:{4:'pillion', 8:'saddle'}, groups:{6:'saddle', 7:'saddle'}, meshes:{1:'pillion.strap'}},
  // 驾驶员脚踏和后上方的乘员脚踏共用同侧的模型节点。
  7310: {base:'pegL', meshes:{
    1:['pegL.carrier','pegL.rider','knurledPeg'], 2:'pegL.carrierBolts', 3:'pegL.heelBolts',
    4:'pegL.heel', 5:['pegL.rider','knurledPeg'], 6:'pegL.carrier'
  }},
  7330: {base:'pegL', meshes:{
    1:['pegL.rearBracket','pegL.passenger','pegL.rearBolt'],
    2:'pegL.passenger', 3:'pegL.rearBracket', 4:'pegL.rearBolt'
  }},
  7331: {base:'pegR', meshes:{
    1:['pegR.rearBracket','pegR.passenger','pegR.rearBolt'],
    2:'pegR.rearBracket', 3:'pegR.passenger', 4:'pegR.rearBolt'
  }},
  7312: {
    base:'mirrorL', parts:{1:'mirrorL', 4:'mirrorR'}, groups:{2:['mirrorL','mirrorR'], 5:'mirrorR'},
    meshes:{3:'mirrorL.pad', 5:'mirrorR.pad'}
  },
  7313: {
    base:'nose', parts:{8:'screen', 15:'nose'},
    groups:{10:'screen', 11:'screen', '12, 13, 14':'screen'}, meshes:{3:'nose.inner',6:'nose.strip',9:'nose.screenBolts'}
  },
  7518: {base:'screen'},
  7361: {base:'nose', meshes:{1:'nose.linerL', 2:'nose.linerR'}},
  7314: {base:'nose', meshes:{
    1:['nose.upperL','nose.upperL.inner'], 4:['nose.upperR','nose.upperR.inner'],
    6:['nose.lowerL','nose.lowerL.inner'], 7:['nose.lowerR','nose.lowerR.inner']
  }},
  7349: {base:'maskStay', meshes:{4:'maskStay.surround',9:'maskStay.ductSeal'}},
  7307: {base:'tank', groups:{6:'tank'}, meshes:{6:'tank.frontCover'}, baseNear:true},
  7315: {base:'fender', parts:{1:'fender'}, meshes:{2:'frontReflector'}},
  7341: {base:'nose', meshes:{4:'nose.grille'}},
  7343: {base:'wingL', parts:{2:'wingL'}, meshes:{3:'wingL.bolts',4:'wingL.trim'}},
  7345: {base:'wingR', parts:{13:'wingR'}, meshes:{5:'wingR.bolts',14:'wingR.trim'}},
  7359: {base:'bellyL', parts:{3:'bellyL'}, meshes:{
    3:['bellyL.paint','bellyL.inner','bellyL.lowerRim'],
    4:['bellyL.foil','bellyL.foil.inner'], 10:'bellyL.stayGrommet',
    11:['bellyL.frontStay','bellyL.frontStay.inner'], 12:'bellyL.frontStayBolt'
  }},
  7360: {base:'bellyR', parts:{5:'bellyR'}, meshes:{
    1:'bellyR.frontStayBolt', 2:['bellyR.frontStay','bellyR.frontStay.inner'], 3:'bellyR.stayGrommet',
    4:['bellyR.rearStay','bellyR.rearStay.inner'],
    5:['bellyR.paint','bellyR.inner','bellyR.lowerRim']
  }},
  7316: {
    base:'trimL', parts:{1:'trimL', 3:'trimR'},
    groups:{2:['trimL','trimR'], 4:['trimL','trimR'], 5:['trimL','trimR'], 6:['trimL','trimR']},
    meshes:{4:['trimL.bolts','trimR.bolts']}
  },
  7319: {base:'tailL', parts:{1:'tailL'}, meshes:{1:'tailPaint', 2:'tailL.liner', 6:'tailL.seatTrim'}, groups:{5:'tailL'}},
  7320: {base:'tailR', parts:{1:'tailR'}, meshes:{1:'tailPaint', 2:'tailR.liner', 6:'tail.centerTrim'}, groups:{5:['tailL','tailR'], 6:['tailL','tailR']}},
  // 选装后座盖与乘员座垫共用安装位置。
  7517: {base:'pillion', baseNear:true}
};

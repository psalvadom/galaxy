(function () {
  'use strict';
  const container = document.getElementById('geoWorld');
  const params = new URLSearchParams(window.location.search);
  const storyQa = params.get('storyzero') === '1' && params.get('storyqa') === '1';
  if (storyQa) {
    if (container) container.classList.add('geo-hidden');
    window.__rpmxGeoReady = false;
    window.__rpmxGeoDisabled = 'story-zero-qa-three-only';
    return;
  }
  if (!container) return;
  const source = document.currentScript.dataset.cesiumSrc;
  let pending = false;
  window.__rpmxGeoReady = false;

  // A catalog request or a scene transition may finish while Cesium downloads.
  // Read the current scene again before creating the second WebGL context.
  function wantsMap() {
    return !document.hidden && !document.body.matches(
      '.restaurant-scene-active,.quick-mode,.story-zero-location-picker,.story-zero-setup-shell,.world-diorama-mode'
    );
  }

  window.__rpmxLoadGeo = function requestMap() {
    if (!wantsMap() || pending || window.__rpmxGeoReady) return;
    if (window.Cesium) return createViewer();
    const script = document.createElement('script');
    script.src = source;
    script.async = true;
    script.fetchPriority = 'low';
    pending = true;
    script.onload = () => {
      pending = false;
      if (wantsMap() && window.Cesium) createViewer();
    };
    script.onerror = () => {
      pending = false;
      script.remove();
      console.warn('[RPMX GEO] Se mantiene la vista de Three.js.');
    };
    document.head.append(script);
  };

  function createViewer() {
   let viewer;
   try {
    const Cesium = window.Cesium;
    viewer = new Cesium.Viewer(container, {
      animation: false,
      timeline: false,
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      infoBox: false,
      selectionIndicator: false,
      baseLayer: false,
      terrainProvider: new Cesium.EllipsoidTerrainProvider(),
      requestRenderMode: true,
      maximumRenderTimeChange: 1
    });

    viewer.imageryLayers.addImageryProvider(new Cesium.OpenStreetMapImageryProvider({
      url: 'https://tile.openstreetmap.org/',
      credit: '© OpenStreetMap contributors'
    }));
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#087c8c');
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#06151d');
    viewer.scene.globe.enableLighting = true;
    viewer.scene.screenSpaceCameraController.minimumZoomDistance = 120;
    viewer.scene.screenSpaceCameraController.maximumZoomDistance = 2500000;

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(-86.94, 20.87, 52000),
      orientation: {
        heading: Cesium.Math.toRadians(6),
        pitch: Cesium.Math.toRadians(-48),
        roll: 0
      }
    });

    const restaurant = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(-86.8756, 20.8482, 12),
      point: {
        pixelSize: 16,
        color: Cesium.Color.fromCssColorString('#ff654d'),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      },
      show: !(document.getElementById('quickModePane') && !document.getElementById('quickModePane').hidden),
      label: {
        text: 'MI RESTAURANTE · DEMO',
        font: '700 14px system-ui',
        fillColor: Cesium.Color.WHITE,
        showBackground: true,
        backgroundColor: Cesium.Color.fromCssColorString('#031218').withAlpha(0.86),
        pixelOffset: new Cesium.Cartesian2(0, -28),
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      }
    });

    const scenarioRestaurants = new Map();

    const pois = [
      ['PUERTO MORELOS', -86.8750, 20.8478],
      ['LEONA VICARIO', -87.2050, 20.9895]
    ];
    for (const [name, lon, lat] of pois) {
      viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(lon, lat, 5),
        point: { pixelSize: 7, color: Cesium.Color.fromCssColorString('#f3b63b'), disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: { text: name, font: '700 11px system-ui', fillColor: Cesium.Color.WHITE, showBackground: true, backgroundColor: Cesium.Color.fromCssColorString('#031218').withAlpha(0.7), pixelOffset: new Cesium.Cartesian2(0, -18), disableDepthTestDistance: Number.POSITIVE_INFINITY }
      });
    }

    function setActiveScenario(id) {
      for (const [scenarioId, entity] of scenarioRestaurants) {
        const active = scenarioId === id;
        entity.point.pixelSize = active ? 16 : 9;
        entity.point.color = Cesium.Color.fromCssColorString(active ? '#ff654d' : '#61bfc1');
        entity.point.outlineWidth = active ? 2 : 1;
        entity.label.show = active;
      }
      viewer.scene.requestRender();
    }

    function syncRestaurants(scenarios) {
      for (const entity of scenarioRestaurants.values()) viewer.entities.remove(entity);
      scenarioRestaurants.clear();
      for (const scenario of scenarios || []) {
        const g = scenario && scenario.restaurant && scenario.restaurant.geo;
        const lat = Number(g && g.lat), lon = Number(g && g.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const entity = viewer.entities.add({position: Cesium.Cartesian3.fromDegrees(lon, lat, 12),point:{pixelSize:9,color:Cesium.Color.fromCssColorString('#61bfc1'),outlineColor:Cesium.Color.WHITE,outlineWidth:1,disableDepthTestDistance:Number.POSITIVE_INFINITY},label:{text:scenario.restaurant.name||'RESTAURANTE',font:'700 12px system-ui',fillColor:Cesium.Color.WHITE,show:false,showBackground:true,backgroundColor:Cesium.Color.fromCssColorString('#031218').withAlpha(.86),pixelOffset:new Cesium.Cartesian2(0,-25),disableDepthTestDistance:Number.POSITIVE_INFINITY}});
        entity._rpmxScenarioId = scenario.id;scenarioRestaurants.set(scenario.id, entity);
      }
      // Catalog sync is data-only. Visibility belongs to the active chooser/game mode.
      viewer.scene.requestRender();
    }

    function setLegacyRestaurantVisible(show) { restaurant.show = !!show; viewer.scene.requestRender(); }

    viewer.screenSpaceEventHandler.setInputAction(function (movement) {
      const picked = viewer.scene.pick(movement.position);if (!Cesium.defined(picked) || !picked.id) return;
      const scenarioId = picked.id._rpmxScenarioId;if (scenarioId && typeof window.__rpmxSelectQuickScenario === 'function') { window.__rpmxSelectQuickScenario(scenarioId); return; }
      if (picked.id === restaurant && typeof window.__rpmxEnterRestaurant === 'function') window.__rpmxEnterRestaurant();
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    function focusRestaurant(scenario) {
      const g = scenario && scenario.restaurant && scenario.restaurant.geo;const lat = Number(g && g.lat), lon = Number(g && g.lng);if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
      if (scenarioRestaurants.has(scenario.id)) setActiveScenario(scenario.id);else { restaurant.position = Cesium.Cartesian3.fromDegrees(lon, lat, 12);restaurant.label.text = scenario.restaurant.name || 'RESTAURANTE · SIM'; }
      viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(lon,lat,8500),orientation:{heading:Cesium.Math.toRadians(6),pitch:Cesium.Math.toRadians(-58),roll:0},duration:.8});viewer.scene.requestRender();return true;
    }

    function show() {
      container.classList.remove('geo-hidden');
      if (!viewer.useDefaultRenderLoop) viewer.useDefaultRenderLoop = true;
      viewer.resize();
      viewer.scene.requestRender();
    }
    function hide() {
      container.classList.add('geo-hidden');
      if (viewer.useDefaultRenderLoop) viewer.useDefaultRenderLoop = false;
    }

    // The synchronous catalog callback may already have run with no viewer.
    if (window.__rpmxQuickScenarios) syncRestaurants(window.__rpmxQuickScenarios);
    const quick = !document.getElementById('quickModePane')?.hidden;
    setLegacyRestaurantVisible(!quick && params.get('storyzero') !== '1');
    if (quick && window.__rpmxSelectedQuickScenario) focusRestaurant(window.__rpmxSelectedQuickScenario);

    window.__rpmxGeo = { active: true, viewer, show, hide, restaurant, focusRestaurant, syncRestaurants, setActiveScenario, setLegacyRestaurantVisible, scenarioRestaurants };
    window.__rpmxGeoReady = true;
    document.body.classList.add('geo-ready');
    if (!wantsMap()) hide();
    viewer.scene.requestRender();
   } catch (error) {
    if (viewer && !viewer.isDestroyed()) viewer.destroy();
    document.body.classList.remove('geo-ready');
    delete window.__rpmxGeo;
    console.error('[RPMX GEO] Cesium fallback to Three world:', error);
    window.__rpmxGeoReady = false;
   }
  }
})();

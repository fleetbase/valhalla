import { ExtensionComponent } from '@fleetbase/ember-core/contracts';

export default {
    setupExtension(app, universe) {
        // Register Valhalla Route Optimization
        universe.whenEngineLoaded('@fleetbase/fleetops-engine', this.registerValhalla);

        // Register settings components
        universe.registerRenderableComponent('fleet-ops:template:settings:routing', new ExtensionComponent('@fleetbase/valhalla-engine', 'organization/valhalla-settings'));
        universe.registerRenderableComponent('fleet-ops:component:admin:routing-settings', new ExtensionComponent('@fleetbase/valhalla-engine', 'admin/valhalla-settings'));
    },

    /**
     * Valhalla is listed as soon as Fleet-Ops loads, but its engine loads only
     * when it first routes or optimizes (or its map router is first needed),
     * not on every Fleet-Ops page. Loading the engine registers its map router.
     */
    registerValhalla(fleetopsEngine, universe) {
        const routeOptimization = fleetopsEngine.lookup('service:route-optimization');
        const routeEngine = fleetopsEngine.lookup('service:route-engine');
        const leafletRoutingControl = fleetopsEngine.lookup('service:leaflet-routing-control');

        let loading = null;
        const load = () => {
            loading ??= universe.extensionManager
                .ensureEngineLoaded('@fleetbase/valhalla-engine')
                .then((valhallaEngine) => {
                    const valhalla = valhallaEngine.lookup('service:valhalla');
                    if (routeOptimization && valhalla) {
                        routeOptimization.register('valhalla', valhalla);
                    }
                    if (routeEngine && valhalla) {
                        routeEngine.register('valhalla', valhalla, { display: true });
                    }
                    return valhalla;
                })
                .catch((error) => {
                    loading = null;
                    throw error;
                });

            return loading;
        };

        // A Fleet-Ops without lazy registration gets the engine up front, as before.
        if (typeof routeEngine?.registerLazy !== 'function' || typeof routeOptimization?.registerLazy !== 'function') {
            return load();
        }

        routeOptimization.registerLazy('valhalla', { name: 'Valhalla', load });
        routeEngine.registerLazy('valhalla', { name: 'Valhalla', load }, { display: true });
        leafletRoutingControl?.registerLazy?.('valhalla', load);
    },
};

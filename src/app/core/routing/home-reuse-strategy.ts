import {
  type ActivatedRouteSnapshot,
  type DetachedRouteHandle,
  RouteReuseStrategy,
} from '@angular/router';

/**
 * Keeps the home page (and its WebGL work carousel) mounted while a project
 * case study is open, so closing a card can fold it back into the same slot
 * instead of rebuilding the page. Every other route behaves as usual.
 */
export class HomeReuseStrategy implements RouteReuseStrategy {
  shouldReuseRoute(
    future: ActivatedRouteSnapshot,
    curr: ActivatedRouteSnapshot,
  ): boolean {
    if (future.routeConfig === curr.routeConfig) return true;
    return (
      future.data['keepHome'] === true && curr.data['keepHome'] === true
    );
  }

  shouldDetach(): boolean {
    return false;
  }

  store(): void {
    // Nothing is detached; the home route is reused in place.
  }

  shouldAttach(): boolean {
    return false;
  }

  retrieve(): DetachedRouteHandle | null {
    return null;
  }
}

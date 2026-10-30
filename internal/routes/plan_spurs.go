package routes

// Remove exact out-and-return branches from newly generated plans. This only
// joins coordinates already at the same road junction; it never draws a new
// connection across a block or removes a genuine loop. Required destinations
// (including stops between geometry vertices) protect their access branches.
func trimPlanSpurs(route SnappedRoute, request PlanRequest) (SnappedRoute, bool) {
	if request.AllowRetracing || len(request.Prefix) > 0 || len(request.Base) > 0 {
		return route, false
	}
	points := make([]Point, 0, len(route.Points))
	changed := false
	for _, point := range route.Points {
		if len(points) > 0 && HaversineMeters(points[len(points)-1], point) < .01 {
			changed = true
			continue
		}
		points = append(points, point)
		for len(points) >= 3 {
			n := len(points)
			junction := points[n-3]
			if HaversineMeters(junction, points[n-1]) > 1 {
				break
			}
			required := false
			for _, stop := range request.Stops {
				if HaversineMeters(junction, stop.Point) > 100 && distanceToPath(points[n-3:], stop.Point) <= 100 {
					required = true
					break
				}
			}
			if required {
				break
			}
			points = points[:n-2]
			changed = true
		}
	}
	if !changed {
		return route, false
	}
	route.Points = points
	route.DistanceM, route.ElevationGain = routeMetrics(points)
	route.Surface = nil // Surface offsets belong to the original geometry.
	return route, true
}

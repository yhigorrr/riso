import type { Able, MoveableManagerInterface, Renderer } from "react-moveable";

// Ink badge and centre mark
const InkBadge: Able<{ badge?: string; filter?: string }> = {
    name: "badge",
    props: ["badge", "filter"],
    events: [],
    render(moveable: MoveableManagerInterface<{ badge: string; filter: string }>, React: Renderer) {
        const [nw, ne, , se] = moveable.getState().renderPoses;
        const length = Math.hypot(ne[0] - nw[0], ne[1] - nw[1]) || 1;
        const [ux, uy] = [(ne[0] - nw[0]) / length, (ne[1] - nw[1]) / length];
        return [
            React.createElement(
                "div",
                {
                    key: "badge",
                    className:
                        "riso-transform-badge pointer-events-none absolute top-0 left-0 grid size-5 place-items-center rounded-full bg-primary text-sm leading-none font-semibold text-primary-foreground",
                    "aria-hidden": true,
                    style: {
                        filter: `url(#${moveable.props.filter})`,
                        transform: `translate(${nw[0] - ux * 22}px,${nw[1] - uy * 22}px) translate(-50%,-50%) rotate(${Math.atan2(uy, ux)}rad)`,
                    },
                },
                moveable.props.badge,
            ),
            React.createElement("div", {
                key: "centre",
                className:
                    "riso-transform-center pointer-events-none absolute top-0 left-0 size-3 crosshair",
                "aria-hidden": true,
                style: {
                    transform: `translate(${(nw[0] + se[0]) / 2}px,${(nw[1] + se[1]) / 2}px) translate(-50%,-50%)`,
                },
            }),
        ];
    },
};
export const transformAbles = [InkBadge];

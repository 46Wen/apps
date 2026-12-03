# M Cluster

The light version of [Cluster Themes](../cluster_themes/README.md), made for the owner's car: one theme, **M-style**
(an M8's cluster: shift lights, boost and temperatures), shown in **Sport and Sport Plus**. In Comfort, Eco Pro and
every other mode BMW's own cluster stays untouched, with Waze on Cluster's map.

Same engine as Cluster Themes (`shared/hud.js`), without the other 13 themes, the Waze map inside the theme, the badge,
alerts, G-meter, holiday lights, demo and the media state. **Comfort to Sport at once:** with **M ready in the background** on (the default) and cluster-render 0.8.18 or newer,
the M theme is loaded on the cluster in the other modes but invisible (cluster-render's *preload*: the KOMBI has our
scene fetched, not mapped). BMW's own cluster stays untouched, its right-hand display included, and pressing SPORT only
makes the layers visible: no 5 MB of pictures through the 2500 KB/s upload budget, no shaders to build. The log says
`"m" shown from the background (preloaded: made visible, 13 layers in 0 ms)`. Turn it off (or with an older
cluster-render) and nothing of ours is on the cluster outside Sport; the switch then takes a second or two.

**Install one or the other:** M Cluster and Cluster Themes both draw the whole cluster.

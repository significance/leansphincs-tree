import { createApp } from "vue";
import "./style.css";
import "./log.css";

import { full, midi } from "./profile";
if (midi) document.title = "leanSPHINCS · MIDI";
const entry = full ? import("./standard/StandardApp.vue") : import("./App.vue");
entry.then(({ default: App }) => createApp(App).mount("#root"));

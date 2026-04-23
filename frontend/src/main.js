import { createApp } from "vue";
import Antd from "ant-design-vue";
import App from "./App.vue";
import router from "./router";
import "ant-design-vue/dist/reset.css";
import "./styles/main.css";

document.documentElement.lang = "zh-CN";

createApp(App).use(router).use(Antd).mount("#app");

sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel",
    "project1/model/models"
], function (UIComponent, JSONModel, models) {
    "use strict";

    return UIComponent.extend("project1.Component", {

        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init: function () {

            // call base init
            UIComponent.prototype.init.apply(this, arguments);

            // -------------------- DEVICE MODEL --------------------
            this.setModel(models.createDeviceModel(), "device");

            // -------------------- APP MODEL --------------------
            var oAppModel = new JSONModel({
                Mode: "Display",
                Header: {
                    ID: "",
                    status_ID: "",
                    statusDesc: "",
                    overallComments: ""
                },
                Items: [],
                busy: false
            });

            this.setModel(oAppModel, "appModel");

            // -------------------- ROUTER --------------------
            this.getRouter().initialize();
        }

    });
});
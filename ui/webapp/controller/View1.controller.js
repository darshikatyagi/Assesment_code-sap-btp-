sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast"
], function (Controller, MessageToast) {
    "use strict";

    return Controller.extend("project1.controller.View1", {

        onCreateButtonPress: function () {
            const oRouter = this.getOwnerComponent().getRouter();

            oRouter.navTo("RouteDetail", {
                ID: "new"
            });
        },

        onListItemPress: function (oEvent) {
            const oItem = oEvent.getSource();
            const oContext = oItem.getBindingContext();

            const sID = oContext.getProperty("ID");

            const oRouter = this.getOwnerComponent().getRouter();
            oRouter.navTo("RouteDetail", {
                ID: sID
            });
        }

    });
});
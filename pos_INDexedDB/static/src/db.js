/** @odoo-module **/

import { PosDB } from "@point_of_sale/app/store/db";
import { patch } from "@web/core/utils/patch";
import { Component, useState, onWillStart } from "@odoo/owl";
import { loadJS } from "@web/core/assets";

const CACHE = {};

patch(PosDB.prototype, {

    async load(store, deft) {
        console.log('keyyyyyyyyyyyyyyyyyyyyy',store);
        if (!this.db) {
            console.log("Localbase is not initialized");

            // Load Localbase script if not already loaded
            await loadJS("/HUopuo_pos_INDexedDB/static/src/lib/localbase.dev.js");
            console.log("Localbase loaded in function save successfully");

            // Initialize Localbase database
            this.db = new Localbase('openerp_pos_db');
        }
        try {
        const xx = await this.db.collection('openerp_pos_db').doc(this.name + "_" + store).get().then(localValue => {
                // Process retrieved value here if needed
                // console.log('Resolved value:', localValue);
                // console.log('Object:', localValue.object); // Assuming xx has an 'object' property
            });
        }
        catch (error) {
            console.error('Error retrieving document:', error);
           var data = localStorage[this.name + "_" + store];
        if (data !== undefined && data !== "") {
            data = JSON.parse(data);
            CACHE[store] = data;
            return data;
        } else {
            return deft;
        }
        }

        var data = localStorage[this.name + "_" + store];
        if (data !== undefined && data !== "") {
            data = JSON.parse(data);
            CACHE[store] = data;
            return data;
        } else {
            return deft;
        }
    },

    async save(store, data) {
        console.log(' keyyy save function save',store,'data in file custom function save',data);
        if (!this.db) {
            console.log("Localbase is not initialized");

            // Load Localbase script if not already loaded
            await loadJS("/HUopuo_pos_INDexedDB/static/src/lib/localbase.dev.js");
            console.log("Localbase loaded in function save successfully");

            // Initialize Localbase database
            this.db = new Localbase('openerp_pos_db');
        }

        const key = this.name + "_" + store;

        try {
//            console.log('this.key', key,'data in file custom function save',data);


            const result = await this.db.collection('openerp_pos_db').add({ object: JSON.stringify(data) }, key).then(localValue => {
                // Process result if needed
                // console.log('Retrieved data:', localValue.object);
            });

            // Additional logging or processing if needed
            // console.log('Data saved successfully to Localbase', result.object);
        } catch (error) {
            console.error('Error saving data to Localbase:', error);
               await super.save(store, data);

        }

        await super.save(store, data);
    },
      async  remove_all_unpaid_orders() {
      await  this.save("unpaid_orders", []);
    },

    async get_orders() {
        return await this.load("orders", []);
    },
    async get_order(order_id) {
        var orders = await this.get_orders();
        for (var i = 0, len = orders.length; i < len; i++) {
            if (orders[i].id === order_id) {
                return orders[i];
            }
        }
        return undefined;
    },
    async remove_order(order_id) {
        var orders = await this.load("orders", []);
        orders = orders.filter((order) => order.id !== order_id);
       await this.save("orders", orders);
    },
    async  remove_all_orders() {
        await this.save("orders", []);
    },
   async save_unpaid_order(order) {
        var order_id = order.uid;
        var orders = await this.load("unpaid_orders", []);
        var serialized = order.export_as_JSON();

        for (var i = 0; i < orders.length; i++) {
            if (orders[i].id === order_id) {
                orders[i].data = serialized;
               await this.save("unpaid_orders", orders);
                return order_id;
            }
        }

        orders.push({ id: order_id, data: serialized });
      await  this.save("unpaid_orders", orders);
        return order_id;
    },
  async  remove_unpaid_order(order) {
        var orders = await this.load("unpaid_orders", []);
        orders = orders.filter((o) => o.id !== order.uid);
       await  this.save("unpaid_orders", orders);
    },
   async get_unpaid_orders() {
        var saved = await this.load("unpaid_orders", []);
        var orders = [];
        for (var i = 0; i < saved.length; i++) {
            orders.push(saved[i].data);
        }
        return orders;
    },
   async  get_unpaid_orders_to_sync(ids) {
        const savedOrders = await this.load("unpaid_orders", []);
        return savedOrders.filter(
            (order) =>
                ids.includes(order.id) &&
                (order.data.server_id ||
                    order.data.lines.length ||
                    order.data.statement_ids.length ||
                    order.data.booked)
        );
    },
   async set_order_to_remove_from_server(order) {
        if (order.server_id === undefined) {
            return;
        }
        const to_remove =  await new Set(
            [ await this.load("unpaid_orders_to_remove", []), order.server_id].flat()
        );
       await this.save("unpaid_orders_to_remove", [...to_remove]);
    },

    async get_ids_to_remove_from_server() {
        return await this.load("unpaid_orders_to_remove", []);
    },


   async set_ids_removed_from_server(ids) {
        var to_remove = await this.load("unpaid_orders_to_remove", []);

        to_remove = to_remove.filter((id) => !ids.includes(id));
       await this.save("unpaid_orders_to_remove", to_remove);
    },
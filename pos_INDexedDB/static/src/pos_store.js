import { PosStore } from "@point_of_sale/app/store/pos_store";
import { patch } from "@web/core/utils/patch";
  patch(PosStore.prototype, {
  async _processData(loadedData) {
        this.version = loadedData["version"];
        this.company = loadedData["res.company"];
        this.dp = loadedData["decimal.precision"];
        this.units = loadedData["uom.uom"];
        this.units_by_id = loadedData["units_by_id"];
        this.states = loadedData["res.country.state"];
        this.countries = loadedData["res.country"];
        this.langs = loadedData["res.lang"];
        this.taxes = loadedData["account.tax"];
        this.taxes_by_id = loadedData["taxes_by_id"];
        this.pos_session = loadedData["pos.session"];
        await this._loadPosSession();
        this.config = loadedData["pos.config"];
        this._loadPoSConfig();
        this.bills = loadedData["pos.bill"];
        this.partners = loadedData["res.partner"];
        this.addPartners(this.partners);
        this.picking_type = loadedData["stock.picking.type"];
        this.user = loadedData["res.users"];
        this.pricelists = loadedData["product.pricelist"];
        this.default_pricelist = loadedData["default_pricelist"];
        this.currency = loadedData["res.currency"];
        this.db.add_attributes(loadedData["attributes_by_ptal_id"]);
        this.db.add_categories(loadedData["pos.category"]);
        this.db.add_combos(loadedData["pos.combo"]);
        this.db.add_combo_lines(loadedData["pos.combo.line"]);
        this._loadProductProduct(loadedData["product.product"]);
        this.db.add_packagings(loadedData["product.packaging"]);
        this.attributes_by_ptal_id = loadedData["attributes_by_ptal_id"];
        this._add_ptal_ids_by_ptav_id(this.attributes_by_ptal_id);
        this.cash_rounding = loadedData["account.cash.rounding"];
        this.payment_methods = loadedData["pos.payment.method"];
        this._loadPosPaymentMethod();
        this.fiscal_positions = loadedData["account.fiscal.position"];
        this.base_url = loadedData["base_url"];
        this.pos_has_valid_product = loadedData["pos_has_valid_product"];
        this.db.addProductIdsToNotDisplay(loadedData["pos_special_products_ids"]);
        this.partner_commercial_fields = loadedData["partner_commercial_fields"];
        this.show_product_images = loadedData["show_product_images"] === "yes";
        this.show_category_images = loadedData["show_category_images"] === "yes";
        await this._loadPosPrinters(loadedData["pos.printer"]);
        this.open_orders_json = loadedData["open_orders"];
    },
  async  _loadPosSession() {
         // We need to do it here, since only then the local storage has the correct uuid
       await this.db.save("pos_session_id", this.pos_session.id);
        const orders = await this.db.get_orders();
        const sequences = orders.map((order) => order.data.sequence_number + 1);
        this.pos_session.sequence_number = Math.max(this.pos_session.sequence_number, ...sequences);
        this.pos_session.login_number = odoo.login_number;
    },
        async load_orders() {
        this.loadingOrderState = true;
        var jsons = await this.db.get_unpaid_orders();
        await this._loadMissingProducts(jsons);
        await this._loadMissingPartners(jsons);
        var orders = [];

        for (const json of jsons) {
            if (
                json.pos_session_id === this.pos_session.id ||
                json.lines.length > 0 ||
                json.statement_ids.length > 0
            ) {
                try {
                    orders.push(this.createReactiveOrder(json));
                    continue;
                } catch (error) {
                    console.error("There was an error while loading the order", json, error);
                }
            }
           await   this.db.remove_unpaid_order(json);
        }

        orders = orders.sort(function (a, b) {
            return a.sequence_number - b.sequence_number;
        });

        if (orders.length) {
            for (const order of orders) {
                this.orders.add(order);
            }
        }
        this.loadingOrderState = false;
    },

      async _flush_orders(orders, options = {}) {
        try {


            const server_ids = await this._save_to_server(orders, options);
            for (let i = 0; i < server_ids.length; i++) {
                this.validated_orders_name_server_id_map[server_ids[i].pos_reference] =
                    server_ids[i].id;
            }
            return server_ids;
        } catch (error) {
            if (!(error instanceof ConnectionLostError) && !options.printedOrders) {
                for (const order of orders) {
                    const reactiveOrder = this.orders.find((o) => o.uid === order.id);
                    reactiveOrder.finalized = false;
                  await  this.db.remove_order(reactiveOrder.uid);
                  await  this.db.save_unpaid_order(reactiveOrder);
                }
              await  this.set_synch("connected");
            }
            throw error;
        } finally {
           await this._after_flush_orders(orders);
        }
    },
     async  push_orders(opts = {}) {

         // The 'printedOrders' is added to prevent printed orders from being reverted to draft
        opts = Object.assign({ printedOrders: true }, opts);
        const get_orders =await this.db.get_orders();
           console.log("order------11111111111push_orders");
            console.log(get_orders);
         return this.pushOrderMutex.exec(async () => {  await this._flush_orders(get_orders, opts)  });

    },
     async   push_single_order(order) {

            console.log("order------11111111111push_single_order");
            console.log(order);
           console.log(order.export_as_JSON());
        const order_id = await this.db.add_order(order.export_as_JSON());
        const db_order= await this.db.get_order(order_id);

        return this.pushOrderMutex.exec(async () => {
            await this._flush_orders([db_order], order._getOrderOptions());
        });
    },

     async set_synch(status, pending) {
        if (["connected", "connecting", "error", "disconnected"].indexOf(status) === -1) {
            console.error(status, " is not a known connection state.");
        } else if (status === "connected") {
            this.showOfflineWarning = true;
        }
         const orders_length= await this.db.get_orders().length;
         const ids_length = await  this.db.get_ids_to_remove_from_server().length;
        pending =
            pending || orders_length +ids_length ;
        this.synch = { status, pending };
    },


        async sendDraftToServer() {
        const ordersUidsToSync = [...this.ordersToUpdateSet].map((order) => order.uid);
        const ordersToSync = await this.db.get_unpaid_orders_to_sync(ordersUidsToSync);
          console.log('222222222222222222222222');
        const ordersResponse = await this._save_to_server(ordersToSync, { draft: true });
        const orders = [...this.ordersToUpdateSet].map((order) => order);
        ordersResponse.forEach((orderResponseData) => this._updateOrder(orderResponseData, orders));
        this.ordersToUpdateSet.clear();
    },
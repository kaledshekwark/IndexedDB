/** @odoo-module **/
 import { Component,useState ,onWillStart} from "@odoo/owl";
 import { registry } from '@web/core/registry';
 import { loadJS } from "@web/core/assets";


export class Localbasedb extends Component {

    setup() {
              onWillStart(async () => {

                    await loadJS("/HUopuo_pos_INDexedDB/static/src/lib/localbase.dev.js");
//                    await loadJS("https://unpkg.com/localbase/dist/localbase.dev.js");
                    console.log("Localbase in class localbasedb loaded successfully");
                          // Initialize Localbase
                    this.db = new Localbase('mydb');
                    console.log("Localbase initialized");

                    // Example: Add a document to a collection
                    await this.db.collection('users').add({ id: 1, name: 'John Doe' });
                       });

              this.state = useState({ value: 1 });
    }
     adddb() {
       this.db.collection('users').add({ id: this.state.value, name: 'khaled' });
        }
    increment() {
        this.state.value++;
    }
}

Localbasedb.template = 'HUopuo_pos_INDexedDB.Localbasedb';
registry.category('actions').add('HUopuo_pos_INDexedDB.Externallibraire', Localbasedb);
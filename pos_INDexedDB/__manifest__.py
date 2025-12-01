# -*- coding: utf-8 -*-
{
    'name': "Indexeddb Pos",
    'version': '1.0.0',
    'summary': """Work With indexeddb  instead of localStorage""",
    'description': """This module adds custom features to Odoo POS using IndexedDB.""",
    'author': 'khaled Alshekh wark',

    'sequence': -151,
    'website': "https://www.odoo.com",
    'category': 'Point of Sale',
    'depends': ["web",'point_of_sale'],
    'data': [

        'views/external_libraries.xml'
    ],

    'assets': {
        'point_of_sale._assets_pos': [
            'HUopuo_pos_INDexedDB/static/src/**/*.js',
             'HUopuo_pos_INDexedDB/static/src/**/*.xml',
        ],

    },
    'license': 'AGPL-3',
    'installable': True,
    'auto_install': False,
    'application': True,
}
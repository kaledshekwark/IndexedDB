# -*- coding: utf-8 -*-
from odoo import api, fields, models


class Tranning(models.Model):
    _name="tranning"
    _description=" for just Tranning"


    name=fields.Char()
    description=fields.Text()
    age=fields.Integer()
    price=fields.Float()


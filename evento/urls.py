from django.urls import path
from . import views

urlpatterns = [
    path("login/", views.login_admin, name="login_admin"),
    path("dashboard/", views.dashboard_admin, name="dashboard_admin"),
    path("dashboard/salvar/", views.salvar_convidado, name="salvar_convidado"),
    path("dashboard/salvar/<int:id>/", views.salvar_convidado, name="editar_convidado"),
    path("dashboard/excluir/<int:id>/", views.excluir_convidado, name="excluir_convidado"),
    path("dashboard/confirmar/<int:id>/", views.confirmar_pagamento, name="confirmar_pagamento"),
]


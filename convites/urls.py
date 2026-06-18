from django.urls import path

from . import views

urlpatterns = [
    path("", views.landing_page, name="landing"),
    path("api/presenca/", views.salvar_presenca, name="salvar_presenca"),
    path("api/pix/", views.gerar_pix, name="gerar_pix"),
]

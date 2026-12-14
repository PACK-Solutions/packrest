"use client";

import Link from "next/link";
import {
  Info,
  ListChecks,
  KeyRound,
  AlertTriangle,
  Database,
  Wrench,
  Dices,
  Boxes,
  Route,
  Sparkles,
  Download,
  BookOpen,
} from "lucide-react";

import { Card, CardHeader, CardBody } from "@/components/Card";
import StatusBadge from "@/components/StatusBadge";
import { statusHelp, COMMON_STATUS_CODES } from "@/lib/status-help";

// Static help / diagnostic page. Client component to stay consistent with the
// rest of the static export; it reuses `statusHelp` so the status-code
// reference here and the inline explanation in the response panel never drift.

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="bg-primary text-primary-foreground mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold">
        {n}
      </span>
      <span className="text-sm">{children}</span>
    </li>
  );
}

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="from-foreground to-muted-foreground bg-gradient-to-r bg-clip-text text-2xl font-semibold text-transparent">
          Aide &amp; diagnostic
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Comment utiliser PACKRest et comprendre les réponses des APIs.
        </p>
      </header>

      <Card>
        <CardHeader>
          <Info className="text-muted-foreground size-3.5" />
          <span className="font-semibold">Qu&apos;est-ce que PACKRest ?</span>
        </CardHeader>
        <CardBody className="space-y-2 p-4 text-sm">
          <p>
            PACKRest est une <strong>application de bureau</strong>{" "}
            qui charge les contrats OpenAPI des APIs PACK Solutions et vous
            permet de les
            appeler sans écrire de code. Tout se passe sur votre machine : il
            n&apos;y a pas de serveur intermédiaire.
          </p>
          <p className="text-muted-foreground">
            Les formulaires sont générés à partir du contrat de chaque API :
            champs, types, valeurs autorisées et descriptions viennent
            directement du contrat. Renseignez les valeurs à envoyer, obtenez
            un token, puis exécutez.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <ListChecks className="text-muted-foreground size-3.5" />
          <span className="font-semibold">Comment ça marche</span>
        </CardHeader>
        <CardBody className="p-4">
          <ol className="space-y-2.5">
            <Step n={1}>
              Choisissez une <strong>API</strong> dans le menu de gauche.
            </Step>
            <Step n={2}>
              Choisissez un <strong>endpoint</strong> (une action) dans la liste.
            </Step>
            <Step n={3}>
              Renseignez le <strong>formulaire</strong> — les champs, leurs
              descriptions et les valeurs autorisées viennent du contrat de
              l&apos;API.
            </Step>
            <Step n={4}>
              Cliquez sur <strong>« Obtenir un token »</strong> (les scopes
              requis sont déjà cochés). Le clientId / clientSecret se
              renseignent une fois dans{" "}
              <Link href="/settings" className="underline">
                Paramètres
              </Link>
              .
            </Step>
            <Step n={5}>
              <strong>Exécutez</strong> la requête et lisez la réponse dans le
              panneau de droite.
            </Step>
          </ol>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <BookOpen className="text-muted-foreground size-3.5" />
          <span className="font-semibold">Documentation &amp; liens</span>
        </CardHeader>
        <CardBody className="space-y-3 p-4 text-sm">
          <div>
            <p className="font-semibold">Documentation Scalar</p>
            <p className="text-muted-foreground">
              Sur la page d&apos;une API, le bouton{" "}
              <strong>« Documentation Scalar »</strong> affiche le contrat
              complet en lecture seule : endpoints, schémas, exemples et
              descriptions, avec une recherche. Elle complète la liste des
              endpoints sans la remplacer : pour envoyer une requête, cliquez
              sur <strong>« Tester les endpoints »</strong>.
            </p>
          </div>
          <div>
            <p className="font-semibold">Suivre les liens d&apos;une réponse</p>
            <p className="text-muted-foreground">
              Quand une réponse contient des liens (<code>_links</code>),
              l&apos;onglet <strong>Liens</strong> du panneau de réponse les
              liste. Le bouton dépend de l&apos;opération visée par le lien :
            </p>
            <ul className="text-muted-foreground mt-1 list-disc space-y-1 pl-5">
              <li>
                <strong>« Suivre »</strong> : lecture (GET) de la ressource, sans
                confirmation.
              </li>
              <li>
                <strong>« Exécuter POST »</strong> (ou PUT, PATCH, DELETE) : une
                action comme <code>submit</code>, envoyée sans corps après
                confirmation.
              </li>
              <li>
                <strong>« Ouvrir le formulaire »</strong> : l&apos;action attend
                un corps, ou votre token n&apos;a pas le scope requis. Son
                formulaire s&apos;ouvre avec les paramètres du lien et les scopes
                cochés : complétez, obtenez un token, puis exécutez.
              </li>
            </ul>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <Route className="text-muted-foreground size-3.5" />
          <span className="font-semibold">Le parcours guidé</span>
        </CardHeader>
        <CardBody className="space-y-2 p-4 text-sm">
          <p>
            Le <strong>Parcours de souscription</strong> (menu de gauche,
            section <em>Parcours</em>) enchaîne pour vous les appels des
            différentes APIs dans le bon ordre : personne, moyen de paiement,
            contrat, versements, service requests, puis décision et suivi.
          </p>
          <p className="text-muted-foreground">
            À chaque étape, le formulaire est <strong>pré-rempli</strong> avec
            les identifiants récupérés aux étapes précédentes et{" "}
            <strong>le token est obtenu automatiquement</strong> — vous
            n&apos;avez qu&apos;à compléter puis exécuter. Les valeurs collectées
            (product_id, person_id, numéro de contrat…) apparaissent dans le
            panneau <em>Contexte</em> et restent modifiables. Sur les étapes de
            type « liste » (produits, fonds, allocations), choisissez une ou
            plusieurs lignes : la sélection alimente les étapes suivantes. La
            progression est conservée tant que l&apos;application reste ouverte.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <KeyRound className="text-muted-foreground size-3.5" />
          <span className="font-semibold">Les scopes OAuth2</span>
        </CardHeader>
        <CardBody className="space-y-2 p-4 text-sm">
          <p>
            Un <strong>scope</strong>{" "}
            est une permission : il indique à l&apos;API ce que votre token a le
            droit de faire (par exemple lire
            ou modifier une fiche). Chaque endpoint déclare les scopes dont il a
            besoin.
          </p>
          <p className="text-muted-foreground">
            Dans le panneau <em>Authentification</em>, les scopes{" "}
            <strong>requis</strong>{" "}
            par l&apos;opération sont déjà cochés — en cas de doute, laissez la
            sélection telle quelle. Les scopes{" "}
            <strong>optionnels</strong> ne sont utiles que si vous en avez
            explicitement besoin. Un token sans le bon scope reçoit une réponse{" "}
            <strong>403 (Accès refusé)</strong>.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <Boxes className="text-muted-foreground size-3.5" />
          <span className="font-semibold">Les outils du bandeau</span>
        </CardHeader>
        <CardBody className="space-y-3 p-4 text-sm">
          <div>
            <p className="flex items-center gap-1.5 font-semibold">
              <Dices className="size-3.5" />
              Générateur d&apos;UUID
            </p>
            <p className="text-muted-foreground">
              Le bouton <em>UUID</em>, en haut à droite du bandeau, ouvre un
              petit panneau qui affiche un <strong>UUID</strong> (un identifiant
              unique) prêt à l&apos;emploi. Cliquez sur{" "}
              <strong>« Copier »</strong> pour le récupérer, ou sur{" "}
              <strong>« Régénérer »</strong> pour en obtenir un autre. Pratique
              lorsqu&apos;un champ du formulaire attend un identifiant unique que
              vous devez fournir vous-même.
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 font-semibold">
              <KeyRound className="size-3.5" />
              Collecteur d&apos;IDs
            </p>
            <p className="text-muted-foreground">
              Quand vous <strong>créez une ressource</strong> (une requête{" "}
              <strong>POST</strong> qui réussit), PACKRest mémorise
              automatiquement son <strong>id</strong>, et celui des éléments
              d&apos;une <strong>liste</strong> (une requête <strong>GET</strong>{" "}
              sur une collection). Le bouton <em>IDs</em> du bandeau — avec
              une pastille indiquant le nombre d&apos;ids créés retenus — ouvre
              la liste des <strong>5 dernières ressources créées par API</strong>
              ; celles créées par le parcours portent la pastille{" "}
              <strong>« Parcours »</strong>. Copiez un id d&apos;un clic pour le
              réutiliser dans une autre requête. Les boutons{" "}
              <strong>« Vider cette API »</strong> et{" "}
              <strong>« Tout vider »</strong> effacent la liste quand vous
              n&apos;en avez plus besoin.
            </p>
            <p className="text-muted-foreground">
              Dans un formulaire, chaque champ d&apos;id (un paramètre de chemin
              ou un champ <code>…_id</code> du corps) a sa propre icône{" "}
              <em>clé</em> : elle propose, avec une recherche, les ids créés ou
              vus dans les listes de la ressource que le champ attend (des
              personnes sur <code>person_id</code> ou{" "}
              <code>subscriber_id</code>, des fonds sur <code>fund_id</code>),
              et remplit le champ d&apos;un clic. Un champ qui ne désigne aucune
              ressource connue des contrats n&apos;a pas d&apos;icône. Sur{" "}
              <code>product_id</code>, elle charge elle-même la liste des
              produits la première fois.
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 font-semibold">
              <Sparkles className="size-3.5" />
              Générateur de champs
            </p>
            <p className="text-muted-foreground">
              Le bouton <em>Valeurs test</em> du bandeau génère des{" "}
              <strong>valeurs d&apos;exemple valides</strong> pour les champs
              courants : IBAN, BIC, numéro de sécurité sociale, SIREN et SIRET.
              Les valeurs sont fictives mais respectent la clé de contrôle, donc
              elles passent la validation de format. Copiez celle qu&apos;il vous
              faut, régénérez une ligne, ou cliquez sur{" "}
              <strong>« Tout régénérer »</strong>.
            </p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <Download className="text-muted-foreground size-3.5" />
          <span className="font-semibold">Exporter &amp; réutiliser</span>
        </CardHeader>
        <CardBody className="space-y-3 p-4 text-sm">
          <div>
            <p className="font-semibold">Exporter une réponse en Excel</p>
            <p className="text-muted-foreground">
              Lorsque la réponse est un tableau ou un objet, le bouton{" "}
              <strong>« Exporter (Excel) »</strong> du panneau de réponse
              enregistre un vrai classeur <strong>.xlsx</strong> (aplati en
              lignes et colonnes), avec le contexte de la requête en en-tête.
            </p>
          </div>
          <div>
            <p className="font-semibold">Collections Bruno &amp; curl</p>
            <p className="text-muted-foreground">
              <strong>« Exporter (Bruno) »</strong> enregistre l&apos;API
              entière ou la requête courante au format Bruno, et{" "}
              <strong>« Copier en curl »</strong> place la commande équivalente
              dans le presse-papiers. Pour rejouer des requêtes, importez une
              collection depuis{" "}
              <Link href="/collections" className="underline">
                Import Bruno
              </Link>
              .
            </p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <AlertTriangle className="text-muted-foreground size-3.5" />
          <span className="font-semibold">
            Comprendre les codes de réponse
          </span>
        </CardHeader>
        <CardBody className="p-4">
          <p className="text-muted-foreground mb-3 text-sm">
            Le panneau de réponse affiche ces explications automatiquement. Le
            corps complet, les en-têtes et la requête envoyée restent toujours
            consultables dans les onglets.
          </p>
          <ul className="divide-border divide-y">
            {COMMON_STATUS_CODES.map((code) => {
              const help = statusHelp(code);
              if (!help) return null;
              return (
                <li key={code} className="flex gap-3 py-2.5">
                  <span className="w-24 shrink-0 pt-0.5">
                    {code === 0 ? (
                      <StatusBadge label="Réseau" tone="danger" size="sm" />
                    ) : (
                      <StatusBadge code={code} size="sm" />
                    )}
                  </span>
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">{help.title}</p>
                    <p className="text-muted-foreground text-xs">
                      {help.explanation}
                    </p>
                    {help.action && (
                      <p className="text-foreground/80 mt-0.5 text-xs">
                        → {help.action}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <Wrench className="text-muted-foreground size-3.5" />
          <span className="font-semibold">Diagnostic rapide</span>
        </CardHeader>
        <CardBody className="space-y-3 p-4 text-sm">
          <div>
            <p className="font-semibold">Aucune API n&apos;apparaît</p>
            <p className="text-muted-foreground">
              Les contrats ne sont pas encore synchronisés. Suivez les étapes
              « Pour commencer » de l&apos;accueil, ou configurez une source dans{" "}
              <Link href="/settings" className="underline">
                Paramètres
              </Link>
              .
            </p>
          </div>
          <div>
            <p className="font-semibold">
              « Impossible d&apos;obtenir un token »
            </p>
            <p className="text-muted-foreground">
              Vérifiez le clientId / clientSecret dans Paramètres et
              l&apos;environnement sélectionné (Dev / Rec). Le message d&apos;erreur
              reprend la réponse de l&apos;IAM pour vous aider.
            </p>
          </div>
          <div>
            <p className="font-semibold">Le token vient d&apos;expirer</p>
            <p className="text-muted-foreground">
              La pastille en haut du panneau d&apos;authentification affiche le
              temps restant. Recliquez sur « Obtenir un token » pour en générer
              un nouveau.
            </p>
          </div>
          <div>
            <p className="font-semibold">Réponse « Échec réseau »</p>
            <p className="text-muted-foreground">
              La requête n&apos;a pas atteint le serveur : vérifiez votre
              connexion et l&apos;URL de base de l&apos;environnement.
            </p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <Database className="text-muted-foreground size-3.5" />
          <span className="font-semibold">Où sont stockées mes données ?</span>
        </CardHeader>
        <CardBody className="space-y-2 p-4 text-sm">
          <p>
            Vos réglages (clientId, clientSecret, token, configuration GitLab)
            sont conservés <strong>localement sur cette machine</strong>{" "}
            par l&apos;application, sans transiter par un serveur.
          </p>
          <p className="text-muted-foreground">
            Les contrats synchronisés sont écrits dans le dossier de données de
            l&apos;application. Les requêtes ne sont pas enregistrées :
            l&apos;échange se fait via l&apos;export / import de collections
            Bruno.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}

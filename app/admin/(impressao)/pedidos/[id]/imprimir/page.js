import { notFound } from "next/navigation";
import PrintTrigger from "@/components/admin/PrintTrigger";
import { getOrderById, orderCode } from "@/lib/orders";
import { formatCpf, formatPhone, orderStatusLabel } from "@/lib/order-constants";
import { formatPrice } from "@/lib/bike-constants";
import { uploadUrl } from "@/lib/uploads";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const order = getOrderById(id);
  // O título vira o nome sugerido do arquivo ao "Salvar como PDF".
  return { title: order ? `Pedido ${orderCode(order)}` : "Pedido" };
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

function formatCep(cep) {
  return cep ? `${cep.slice(0, 5)}-${cep.slice(5)}` : "";
}

function Field({ label, children, big }) {
  return (
    <div>
      <dt className="text-[9pt] font-semibold uppercase tracking-wide text-neutral-600">{label}</dt>
      <dd className={`break-words text-black ${big ? "text-[15pt] font-semibold leading-tight" : "text-[11.5pt]"}`}>
        {children || "—"}
      </dd>
    </div>
  );
}

function Block({ title, children }) {
  return (
    <section className="break-inside-avoid border-t-2 border-black pt-2">
      <h2 className="text-[10pt] font-bold uppercase tracking-widest text-black">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

// Folha de impressão do pedido (A4, preto e branco) para acompanhar a bike na
// embalagem: bike, cliente, entrega e anotações internas.
export default async function ImprimirPedidoPage({ params }) {
  const { id } = await params;
  const order = getOrderById(id);
  if (!order) notFound();

  const { customer, address, payment, shipping } = order;

  return (
    <div className="min-h-screen bg-bone print:min-h-0 print:bg-white">
      <style>{`@page { size: A4; margin: 12mm; }`}</style>
      <PrintTrigger backHref={`/admin/pedidos/${order.id}`} />

      <div className="mx-auto my-6 w-full max-w-[210mm] bg-white p-[12mm] text-black shadow-sm print:m-0 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-end justify-between gap-4 pb-3">
          <div>
            <p className="text-[10pt] font-bold uppercase tracking-widest">SB Place · Pedido</p>
            <h1 className="text-[34pt] font-bold leading-none tracking-tight">{orderCode(order)}</h1>
          </div>
          <div className="text-right text-[10.5pt]">
            <p className="inline-block border-2 border-black px-2 py-0.5 font-bold uppercase">
              {orderStatusLabel(order.status)}
            </p>
            <p className="mt-1">Feito em {formatDate(order.createdAt)}</p>
          </div>
        </header>

        <div className="space-y-4">
          <Block title={order.source === "link" ? "Link de pagamento" : "Bike"}>
            {order.bikeImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={uploadUrl(order.bikeImage, 1200)}
                alt=""
                className="mb-2 max-h-[80mm] w-full object-contain grayscale"
              />
            )}
            <p className="text-[18pt] font-bold leading-tight">{order.bikeName}</p>
            <p className="mt-1 text-[11.5pt]">
              {formatPrice(order.amountCents)} · {order.installments}x de{" "}
              {formatPrice(order.installmentValueCents)} no cartão
              {payment.cardLast4 ? ` final ${payment.cardLast4}` : ""}
              {payment.authorizationCode ? ` · autorização ${payment.authorizationCode}` : ""}
            </p>
          </Block>

          <Block title="Anotações internas">
            <p className="min-h-[18mm] whitespace-pre-wrap break-words border border-black p-2 text-[14pt] font-semibold leading-snug">
              {order.notes}
            </p>
          </Block>

          <Block title="Cliente">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2">
              <Field label="Nome" big>{customer.name}</Field>
              <Field label="CPF">{formatCpf(customer.cpf)}</Field>
              <Field label="Telefone">{formatPhone(customer.phone)}</Field>
              <Field label="E-mail">{customer.email}</Field>
            </dl>
          </Block>

          {address.street && (
            <Block title="Entrega">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-2">
                <div className="col-span-2">
                  <Field label="Endereço" big>
                    {address.street}, {address.number}
                    {address.complement ? ` — ${address.complement}` : ""}
                  </Field>
                </div>
                <Field label="Bairro">{address.district}</Field>
                <Field label="Cidade / UF" big>
                  {address.city} / {address.state}
                </Field>
                <Field label="CEP" big>{formatCep(address.cep)}</Field>
                {shipping.carrier && <Field label="Transportadora">{shipping.carrier}</Field>}
                {shipping.trackingCode && <Field label="Rastreio">{shipping.trackingCode}</Field>}
              </dl>
            </Block>
          )}
        </div>
      </div>
    </div>
  );
}

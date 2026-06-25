import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

const WorkspacePage = ({ eyebrow, title, description, items, accent = 'text-blue-700' }) => {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">{eyebrow}</p>
        <h1 className="text-2xl font-bold text-slate-950">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{description}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <Card key={item.title}>
            <CardHeader>
              <CardTitle className="text-base">{item.title}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-slate-600">
              <p>{item.text}</p>
              <p className={`mt-4 font-semibold ${accent}`}>{item.status}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default WorkspacePage;
